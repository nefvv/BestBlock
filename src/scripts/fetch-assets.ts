import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../lib/database.types.js';

const supabase = createClient<Database>(
  process.env.PUBLIC_SUPABASE_URL_PROD!,
  process.env.SUPABASE_SERVICE_ROLE_KEY_PROD!
);

const BUCKET = 'assets';
const WIKI_API = 'https://minecraft.wiki/api.php';
const USER_AGENT = 'BestBlock/0.1 (personal non-commercial project;)';
const BATCH_SIZE = 50;
const DOWNLOAD_DELAY = 1200;

const TYPES: Record<string, { wikiCategory: string; categoryName: string; categorySlug: string; storageFolder: string }> = {
  block: { wikiCategory: 'Category:Blocks', categoryName: 'Block', categorySlug: 'block', storageFolder: 'minecraft/blocks' },
  item:  { wikiCategory: 'Category:Items',  categoryName: 'Item',  categorySlug: 'item',  storageFolder: 'minecraft/items'  },
  mob:   { wikiCategory: 'Category:Mobs',   categoryName: 'Mob',   categorySlug: 'mob',   storageFolder: 'minecraft/mobs'   },
};

const typeArg = process.argv.find(a => a.startsWith('--type='))?.split('=')[1] ?? 'block';
const config = TYPES[typeArg];
if (!config) { console.error(`Unknown type "${typeArg}". Valid: ${Object.keys(TYPES).join(', ')}`); process.exit(1); }

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }
function slugify(name: string) { return name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''); }

async function getAllTitles(): Promise<string[]> {
  const titles: string[] = [];
  let continueToken: string | undefined;
  let page = 1;
  console.log(`Fetching from ${config.wikiCategory}...`);
  do {
    const params = new URLSearchParams({ action: 'query', list: 'categorymembers', cmtitle: config.wikiCategory, cmtype: 'page', cmlimit: '500', format: 'json', origin: '*', ...(continueToken ? { cmcontinue: continueToken } : {}) });
    const res = await fetch(`${WIKI_API}?${params}`, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) throw new Error(`Wiki category API error: ${res.status}`);
    const data = await res.json();
    const members: { title: string }[] = data?.query?.categorymembers ?? [];
    titles.push(...members.map((m: any) => m.title));
    continueToken = data?.continue?.cmcontinue;
    console.log(`  Page ${page++}: ${members.length} entries (total: ${titles.length})`);
    if (continueToken) await sleep(500);
  } while (continueToken);
  console.log(`Total from wiki: ${titles.length}\n`);
  return titles;
}

async function resolvePageImages(pageTitles: string[]): Promise<Map<string, string>> {
  const imageMap = new Map<string, string>();
  const batches: string[][] = [];
  for (let i = 0; i < pageTitles.length; i += BATCH_SIZE) batches.push(pageTitles.slice(i, i + BATCH_SIZE));
  console.log(`Resolving images in ${batches.length} batches...`);
  for (let i = 0; i < batches.length; i++) {
    const params = new URLSearchParams({ action: 'query', titles: batches[i].join('|'), prop: 'pageimages', piprop: 'original', format: 'json', origin: '*' });
    const res = await fetch(`${WIKI_API}?${params}`, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) { console.warn(`  Batch ${i + 1} error: ${res.status}`); continue; }
    const data = await res.json();
    for (const p of Object.values(data?.query?.pages ?? {}) as any[]) {
      if (p.original?.source) imageMap.set(p.title, p.original.source);
    }
    console.log(`  Batch ${i + 1}/${batches.length} — ${imageMap.size} images resolved so far`);
    if (i < batches.length - 1) await sleep(500);
  }
  console.log(`Images resolved: ${imageMap.size}/${pageTitles.length}\n`);
  return imageMap;
}

async function getAlreadyDoneSlugs(universeId: string, categoryId: string): Promise<Set<string>> {
  const supabaseUrlBase = process.env.PUBLIC_SUPABASE_URL_PROD!.replace('https://', '');
  const { data } = await supabase.from('items').select('slug, image_url').eq('universe_id', universeId).eq('category_id', categoryId);
  const done = new Set<string>();
  for (const item of data ?? []) { if (item.image_url?.includes(supabaseUrlBase)) done.add(item.slug); }
  return done;
}

async function downloadImage(url: string): Promise<Buffer | null> {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) { console.warn(`  Download failed: ${res.status}`); return null; }
  return Buffer.from(await res.arrayBuffer());
}

async function uploadToStorage(buffer: Buffer, path: string): Promise<string | null> {
  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, { contentType: 'image/png', upsert: true });
  if (error) { console.warn(`  Upload failed: ${error.message}`); return null; }
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

async function run() {
  console.log(`\n=== Fetching Minecraft ${config.categoryName}s ===\n`);

  const { data: universe, error: uErr } = await supabase.from('universes').upsert({ name: 'Minecraft', slug: 'minecraft' }, { onConflict: 'slug' }).select().single();
  if (uErr || !universe) { console.error('Universe error:', uErr?.message); process.exit(1); }

  const { data: category, error: cErr } = await supabase.from('categories').upsert({ name: config.categoryName, slug: config.categorySlug, universe_id: universe.id }, { onConflict: 'universe_id, slug' }).select().single();
  if (cErr || !category) { console.error('Category error:', cErr?.message); process.exit(1); }

  const titles = await getAllTitles();
  const imageMap = await resolvePageImages(titles);
  const doneSlugs = await getAlreadyDoneSlugs(universe.id, category.id);
  console.log(`Already completed: ${doneSlugs.size} — will skip these\n`);

  let success = 0, skipped = 0, failed = 0;
  const entries = [...imageMap.entries()];

  for (let i = 0; i < entries.length; i++) {
    const [title, imageUrl] = entries[i];
    const slug = slugify(title);
    const prefix = `[${i + 1}/${entries.length}] ${title}`;

    if (doneSlugs.has(slug)) { console.log(`${prefix} — SKIPPED (already done)`); skipped++; continue; }

    process.stdout.write(`${prefix} ... `);
    await sleep(DOWNLOAD_DELAY);

    const buffer = await downloadImage(imageUrl);
    if (!buffer) { console.log('FAILED (download)'); failed++; continue; }

    const publicUrl = await uploadToStorage(buffer, `${config.storageFolder}/${slug}.png`);
    if (!publicUrl) { console.log('FAILED (upload)'); failed++; continue; }

    const { error: iErr } = await supabase.from('items').upsert(
      { name: title, slug, image_url: publicUrl, universe_id: universe.id, category_id: category.id },
      { onConflict: 'universe_id, slug' }
    );

    if (iErr) { console.log(`FAILED (db: ${iErr.message})`); failed++; }
    else { console.log(`OK (${(buffer.length / 1024).toFixed(0)} KB)`); success++; }
  }

  const noImage = titles.length - imageMap.size;
  const { count } = await supabase.from('items').select('*', { count: 'exact', head: true }).eq('universe_id', universe.id).eq('category_id', category.id);

  console.log(`\n${'─'.repeat(50)}`);
  console.log(`Wiki total pages in category : ${titles.length}`);
  console.log(`Wiki pages with an image     : ${imageMap.size}`);
  console.log(`Wiki pages without any image : ${noImage}`);
  console.log(`─`);
  console.log(`✓ Newly processed this run   : ${success}`);
  console.log(`→ Skipped (already done)     : ${skipped}`);
  console.log(`✗ Failed                     : ${failed}`);
  console.log(`─`);
  console.log(`DB total ${config.categoryName}s stored    : ${count}`);
  if (failed > 0) console.log(`\nRe-run to retry failed items — they will be picked up automatically.`);
}

run();

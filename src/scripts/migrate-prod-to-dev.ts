import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const prod = createClient(
  process.env.PUBLIC_SUPABASE_URL_PROD!,
  process.env.SUPABASE_SERVICE_ROLE_KEY_PROD!
);

const dev = createClient(
  process.env.PUBLIC_SUPABASE_URL_DEV!,
  process.env.SUPABASE_SERVICE_ROLE_KEY_DEV!
);

async function migrateTable(tableName: string, selectCols: string, conflictCol: string) {
  process.stdout.write(`  ${tableName} ... `);
  const { data, error } = await prod.from(tableName).select(selectCols);
  if (error) { console.log(`FAILED (read: ${error.message})`); return; }
  if (!data?.length) { console.log('empty'); return; }
  const { error: writeErr } = await dev.from(tableName).upsert(data as any[], { onConflict: conflictCol });
  if (writeErr) { console.log(`FAILED (write: ${writeErr.message})`); return; }
  console.log(`✓ ${data.length} rows`);
}

async function run() {
  console.log('\n=== Migrating PROD → DEV ===\n');

  // Order matters: respect foreign key dependencies
  await migrateTable('universes',  'id, name, slug',                                      'id');
  await migrateTable('categories', 'id, name, slug, universe_id',                         'id');
  await migrateTable('items',      'id, name, slug, image_url, universe_id, category_id, wins, appearances', 'id');
  await migrateTable('tags',       'id, name, tag_group, universe_id',                    'id');
  await migrateTable('item_tags',  'item_id, tag_id',                                     'item_id, tag_id');

  console.log('\nVotes skipped — dev starts fresh.');
  console.log('\nNote: image_url values still point to PROD storage CDN — images will load fine.');
  console.log('\nDone ✓\n');
}

run();

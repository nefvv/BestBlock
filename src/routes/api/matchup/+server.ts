import { json } from '@sveltejs/kit';
import { supabaseAdmin as supabase } from '$lib/server/supabase-admin';
import { getPoolFromCache, setPoolCache, type PoolItem } from '$lib/server/matchup-pool-cache';
import type { RequestHandler } from './$types';

const LOW_SEEN_PERCENTILE = 0.10; // bottom 10%
const MIN_LOW_SEEN_POOL = 3;      // always at least 3 items in the low-seen pool

function pickFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function loadPool(universeSlug: string): Promise<
  { items: PoolItem[]; lowSeenPool: PoolItem[] } | { error: string; status: number }
> {
  const cached = getPoolFromCache(universeSlug);
  if (cached) return cached;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: universe, error: uErr } = await (supabase as any)
    .from('universes')
    .select('id, matchup_tag_id')
    .eq('slug', universeSlug)
    .single() as { data: { id: string; matchup_tag_id: string | null } | null; error: { message: string } | null };

  if (uErr || !universe) {
    console.error('[matchup] universe lookup failed:', uErr?.message);
    return { error: 'Universe not found', status: 404 };
  }

  let itemQuery = supabase
    .from('items')
    .select('id, name, slug, image_url, appearances')
    .eq('universe_id', universe.id)
    .eq('is_active', true);

  if (universe.matchup_tag_id) {
    const { data: taggedRows } = await supabase
      .from('item_tags')
      .select('item_id')
      .eq('tag_id', universe.matchup_tag_id);
    const taggedIds = (taggedRows ?? []).map((r: { item_id: string }) => r.item_id);
    if (taggedIds.length < 2) {
      console.error(`[matchup] matchup tag filter left fewer than 2 items (${taggedIds.length})`);
      return { error: `Not enough items with the matchup tag (found ${taggedIds.length}, need at least 2)`, status: 500 };
    }
    itemQuery = itemQuery.in('id', taggedIds);
  }

  const { data: items, error } = await itemQuery as unknown as
    { data: PoolItem[] | null; error: { message: string } | null };

  if (error) {
    console.error('[matchup] items query error:', error.message);
    return { error: error.message, status: 500 };
  }
  if (!items || items.length < 2) {
    console.error(`[matchup] not enough items: found ${items?.length ?? 0}`);
    return { error: `Not enough items (found ${items?.length ?? 0}, need at least 2)`, status: 500 };
  }

  const sorted = [...items].sort((a, b) => (a.appearances ?? 0) - (b.appearances ?? 0));
  const poolSize = Math.max(MIN_LOW_SEEN_POOL, Math.ceil(items.length * LOW_SEEN_PERCENTILE));
  const lowSeenPool = sorted.slice(0, poolSize);

  setPoolCache(universeSlug, items, lowSeenPool);
  console.log(`[matchup] pool loaded and cached: ${items.length} items for universe "${universeSlug}"`);

  return { items, lowSeenPool };
}

export const GET: RequestHandler = async ({ url }) => {
  const universeSlug = url.searchParams.get('universe') ?? 'minecraft';

  const result = await loadPool(universeSlug);
  if ('error' in result) {
    return json({ error: result.error }, { status: result.status });
  }

  const { items, lowSeenPool } = result;

  function pickOne() {
    return Math.random() < 0.5 ? pickFrom(items) : pickFrom(lowSeenPool);
  }

  let left = pickOne();
  let right = pickOne();

  let attempts = 0;
  while (right.id === left.id && attempts < 10) {
    right = pickOne();
    attempts++;
  }
  if (right.id === left.id) {
    right = items.find(i => i.id !== left.id)!;
  }

  return json({ left, right });
};

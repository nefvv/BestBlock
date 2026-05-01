import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

const LOW_SEEN_PERCENTILE = 0.10; // bottom 10%
const MIN_LOW_SEEN_POOL = 3;      // always at least 3 items in the low-seen pool

function pickFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const GET: RequestHandler = async ({ url }) => {
  const universeSlug = url.searchParams.get('universe') ?? 'minecraft';
  console.log(`[matchup] request for universe: ${universeSlug}`);

  const { data: universe, error: uErr } = await supabase
    .from('universes')
    .select('id')
    .eq('slug', universeSlug)
    .single();

  if (uErr || !universe) {
    console.error('[matchup] universe lookup failed:', uErr?.message);
    return json({ error: 'Universe not found' }, { status: 404 });
  }
  console.log(`[matchup] universe id: ${universe.id}`);

  const { data: items, error } = await supabase
    .from('items')
    .select('id, name, slug, image_url, appearances')
    .eq('universe_id', universe.id)
    .eq('is_active', true);

  if (error) {
    console.error('[matchup] items query error:', error.message);
    return json({ error: error.message }, { status: 500 });
  }
  if (!items || items.length < 2) {
    console.error(`[matchup] not enough items: found ${items?.length ?? 0}`);
    return json({ error: `Not enough items (found ${items?.length ?? 0}, need at least 2)` }, { status: 500 });
  }
  console.log(`[matchup] pool size: ${items.length} items`);

  // Build the low-seen pool: bottom 10% by appearances, minimum 3 items
  const sorted = [...items].sort((a, b) => (a.appearances ?? 0) - (b.appearances ?? 0));
  const poolSize = Math.max(MIN_LOW_SEEN_POOL, Math.ceil(items.length * LOW_SEEN_PERCENTILE));
  const lowSeenPool = sorted.slice(0, poolSize);

  // Pick each item independently: 50% truly random, 50% from low-seen pool
  function pickOne() {
    return Math.random() < 0.5 ? pickFrom(items) : pickFrom(lowSeenPool);
  }

  let left = pickOne();
  let right = pickOne();

  // Ensure the two picks are different
  let attempts = 0;
  while (right.id === left.id && attempts < 10) {
    right = pickOne();
    attempts++;
  }
  // Fallback: if still same (very small pool), just pick the next in sorted order
  if (right.id === left.id) {
    right = items.find(i => i.id !== left.id)!;
  }

  console.log(`[matchup] picked: ${left.name} vs ${right.name}`);
  return json({ left, right });
};

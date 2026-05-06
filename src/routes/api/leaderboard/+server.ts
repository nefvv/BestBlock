import { json } from '@sveltejs/kit';
import { supabaseAdmin as supabase } from '$lib/server/supabase-admin';
import type { RequestHandler } from './$types';

const MIN_APPEARANCES = 5;

export const GET: RequestHandler = async ({ url }) => {
  const universeSlug = url.searchParams.get('universe') ?? 'minecraft';

  const { data: universe, error: uErr } = await supabase
    .from('universes')
    .select('id')
    .eq('slug', universeSlug)
    .single();

  if (uErr || !universe) {
    return json({ error: 'Universe not found' }, { status: 404 });
  }

  // Single query: fetch all items for the universe so we can compute totalVotes
  // and rank eligible items without a second round-trip.
  const { data: allItems, error } = await supabase
    .from('items')
    .select('id, name, image_url, wins, appearances, is_active')
    .eq('universe_id', universe.id);

  if (error) {
    return json({ error: error.message }, { status: 500 });
  }

  const totalVotes = (allItems ?? []).reduce((sum, i) => sum + i.wins, 0);

  const ranked = (allItems ?? [])
    .filter(i => i.is_active && i.appearances >= MIN_APPEARANCES)
    .map(item => ({
      ...item,
      win_rate: item.appearances > 0 ? item.wins / item.appearances : 0,
    }))
    .sort((a, b) => b.win_rate - a.win_rate);

  return json({ items: ranked, totalVotes });
};

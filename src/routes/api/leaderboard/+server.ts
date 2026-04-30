import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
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

  const [{ data: items, error }, { data: allItems }] = await Promise.all([
    supabase
      .from('items')
      .select('id, name, image_url, wins, appearances')
      .eq('universe_id', universe.id)
      .eq('is_active', true)
      .gte('appearances', MIN_APPEARANCES),
    supabase
      .from('items')
      .select('wins')
      .eq('universe_id', universe.id),
  ]);

  if (error) {
    return json({ error: error.message }, { status: 500 });
  }

  const ranked = (items ?? [])
    .map(item => ({
      ...item,
      win_rate: item.appearances > 0 ? item.wins / item.appearances : 0,
    }))
    .sort((a, b) => b.win_rate - a.win_rate);

  const totalVotes = (allItems ?? []).reduce((sum, i) => sum + i.wins, 0);

  return json({ items: ranked, totalVotes });
};

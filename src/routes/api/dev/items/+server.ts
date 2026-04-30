import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
  const universeSlug = url.searchParams.get('universe');

  // Fetch all universes for the filter dropdown
  const { data: universes, error: uListErr } = await supabase
    .from('universes')
    .select('id, name, slug')
    .order('name');

  if (uListErr) return json({ error: uListErr.message }, { status: 500 });

  let query = supabase
    .from('items')
    .select('id, name, slug, image_url, wins, appearances, is_active, universe_id, universes(name, slug), categories(name, slug), item_tags(tag_id)')
    .order('name');

  if (universeSlug) {
    const universe = (universes ?? []).find(u => u.slug === universeSlug);
    if (universe) query = query.eq('universe_id', universe.id);
  }

  const { data: items, error } = await query;
  if (error) return json({ error: error.message }, { status: 500 });

  const totalVotes = (items ?? []).reduce((sum: number, i: { wins: number }) => sum + i.wins, 0);

  return json({ universes, items, totalVotes });
};

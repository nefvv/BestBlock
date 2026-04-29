import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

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

  const { data: items, error } = await supabase
    .from('items')
    .select('id, name, slug, image_url')
    .eq('universe_id', universe.id);

  if (error || !items || items.length < 2) {
    return json({ error: 'Not enough items' }, { status: 500 });
  }

  // Pick 2 distinct random items
  const shuffled = items.sort(() => Math.random() - 0.5);
  return json({ left: shuffled[0], right: shuffled[1] });
};

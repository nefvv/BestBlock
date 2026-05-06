import { json } from '@sveltejs/kit';
import { supabaseAdmin as supabase } from '$lib/server/supabase-admin';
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
    .select('id, name, slug, image_url, wins, appearances')
    .eq('universe_id', universe.id)
    .eq('is_active', true)
    .order('name');

  if (error) {
    return json({ error: error.message }, { status: 500 });
  }

  return json({ items: items ?? [] });
};

import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
  const { data: item, error } = await supabase
    .from('items')
    .select('id, name, slug, image_url, wins, appearances')
    .eq('slug', params.slug)
    .single();

  if (error || !item) {
    return json({ error: 'Item not found' }, { status: 404 });
  }

  return json({ item });
};

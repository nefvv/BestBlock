import { json } from '@sveltejs/kit';
import { supabaseAdmin as supabase } from '$lib/server/supabase-admin';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
  const { data: item, error } = await supabase
    .from('items')
    .select('id, name, slug, image_url, wins, appearances')
    .eq('slug', params.slug)
    .eq('is_active', true)
    .single();

  if (error || !item) {
    return json({ error: 'Item not found' }, { status: 404 });
  }

  return json({ item });
};

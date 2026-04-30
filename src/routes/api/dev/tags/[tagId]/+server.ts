import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ params }) => {
  const { error } = await supabaseAdmin
    .from('tags')
    .delete()
    .eq('id', params.tagId);

  if (error) return json({ error: error.message }, { status: 500 });
  return json({ ok: true });
};

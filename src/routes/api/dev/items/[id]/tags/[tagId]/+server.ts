import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { requireAdminToken } from '$lib/server/admin-guard';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ params, request }) => {
  requireAdminToken(request);
  const { error } = await supabaseAdmin
    .from('item_tags')
    .delete()
    .eq('item_id', params.id)
    .eq('tag_id', params.tagId);

  if (error) return json({ error: error.message }, { status: 500 });
  return json({ ok: true });
};

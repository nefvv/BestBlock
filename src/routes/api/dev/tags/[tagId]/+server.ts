import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { requireAdminToken } from '$lib/server/admin-guard';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ params, request }) => {
  requireAdminToken(request);

  const { error: deleteError } = await supabaseAdmin
    .from('tags')
    .delete()
    .eq('id', params.tagId);

  if (deleteError) return json({ error: deleteError.message }, { status: 500 });
  return json({ ok: true });
};

import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { requireAdminToken } from '$lib/server/admin-guard';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ params, request }) => {
  requireAdminToken(request);
  const { tag_id } = await request.json();
  if (!tag_id) return json({ error: 'tag_id required' }, { status: 400 });

  const { error } = await supabaseAdmin
    .from('item_tags')
    .insert({ item_id: params.id, tag_id });

  if (error) return json({ error: error.message }, { status: 500 });
  return json({ ok: true }, { status: 201 });
};

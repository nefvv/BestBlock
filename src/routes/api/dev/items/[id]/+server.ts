import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { requireAdminToken } from '$lib/server/admin-guard';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, request }) => {
  requireAdminToken(request);
  const { data: item, error } = await supabaseAdmin
    .from('items')
    .select('id, name, slug, image_url, wins, appearances, is_active, universe_id, category_id, universes(name, slug), categories(name, slug), item_tags(tag_id, tags(id, name, tag_group))')
    .eq('id', params.id)
    .single();

  if (error || !item) return json({ error: 'Item not found' }, { status: 404 });
  return json({ item });
};

export const PATCH: RequestHandler = async ({ params, request }) => {
  requireAdminToken(request);
  const body = await request.json();
  const allowed: Record<string, unknown> = {};
  if (typeof body.is_active === 'boolean') allowed.is_active = body.is_active;

  if (Object.keys(allowed).length === 0) {
    return json({ error: 'Nothing to update' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('items')
    .update(allowed)
    .eq('id', params.id)
    .select('id, is_active')
    .single();

  if (error) return json({ error: error.message }, { status: 500 });
  return json({ item: data });
};

export const DELETE: RequestHandler = async ({ params, request }) => {
  requireAdminToken(request);
  const { error } = await supabaseAdmin
    .from('items')
    .delete()
    .eq('id', params.id);

  if (error) return json({ error: error.message }, { status: 500 });
  return json({ ok: true });
};

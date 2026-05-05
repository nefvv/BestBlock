import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { requireAdminToken } from '$lib/server/admin-guard';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request }) => {
  requireAdminToken(request);
  const { data, error } = await supabaseAdmin
    .from('universes')
    .select('id, name, slug, matchup_tag_id')
    .order('name');
  if (error) return json({ error: error.message }, { status: 500 });
  return json({ universes: data ?? [] });
};

export const POST: RequestHandler = async ({ request }) => {
  requireAdminToken(request);
  const body = await request.json();
  const { name, slug } = body;

  if (!name?.trim() || !slug?.trim()) {
    return json({ error: 'name and slug are required' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('universes')
    .insert({ name: name.trim(), slug: slug.trim() })
    .select('id, name, slug')
    .single();

  if (error) return json({ error: error.message }, { status: 500 });
  return json({ universe: data }, { status: 201 });
};

import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { requireAdminToken } from '$lib/server/admin-guard';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, request }) => {
  requireAdminToken(request);
  const universeSlug = url.searchParams.get('universe');

  let query = supabaseAdmin
    .from('tags')
    .select('id, name, tag_group, universe_id, universes(slug)')
    .order('tag_group', { nullsFirst: true })
    .order('name');

  if (universeSlug) {
    const { data: universe } = await supabaseAdmin
      .from('universes')
      .select('id')
      .eq('slug', universeSlug)
      .single();
    if (universe) query = query.eq('universe_id', universe.id);
  }

  const { data, error } = await query;
  if (error) return json({ error: error.message }, { status: 500 });
  return json({ tags: data ?? [] });
};

export const POST: RequestHandler = async ({ request }) => {
  requireAdminToken(request);
  const body = await request.json();
  const { name, tag_group, universe_slug } = body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return json({ error: 'name is required' }, { status: 400 });
  }

  let universe_id: string | null = null;
  if (universe_slug) {
    const { data: universe } = await supabaseAdmin
      .from('universes')
      .select('id')
      .eq('slug', universe_slug)
      .single();
    universe_id = universe?.id ?? null;
  }

  // Check for duplicate before inserting (no DB unique constraint)
  const dupQuery = supabaseAdmin
    .from('tags')
    .select('id')
    .ilike('name', name.trim());
  if (universe_id) {
    dupQuery.eq('universe_id', universe_id);
  } else {
    dupQuery.is('universe_id', null);
  }
  const { data: existing } = await dupQuery.maybeSingle();
  if (existing) {
    return json({ error: 'A tag with this name already exists in this universe.' }, { status: 409 });
  }

  const { data, error } = await supabaseAdmin
    .from('tags')
    .insert({ name: name.trim(), tag_group: tag_group?.trim() || null, universe_id })
    .select('id, name, tag_group, universe_id')
    .single();

  if (error) {
    if (error.code === '23505') {
      return json({ error: 'A tag with this name already exists in this universe.' }, { status: 409 });
    }
    return json({ error: error.message }, { status: 500 });
  }
  return json({ tag: data }, { status: 201 });
};

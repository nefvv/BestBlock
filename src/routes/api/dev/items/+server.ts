import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { requireAdminToken } from '$lib/server/admin-guard';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, request }) => {
  requireAdminToken(request);
  const universeSlug = url.searchParams.get('universe');

  // Fetch all universes for the filter dropdown
  const { data: universes, error: uListErr } = await supabase
    .from('universes')
    .select('id, name, slug')
    .order('name');

  if (uListErr) return json({ error: uListErr.message }, { status: 500 });

  let query = supabase
    .from('items')
    .select('id, name, slug, image_url, wins, appearances, is_active, universe_id, universes(name, slug), categories(name, slug), item_tags(tag_id)')
    .order('name');

  if (universeSlug) {
    const universe = (universes ?? []).find(u => u.slug === universeSlug);
    if (universe) query = query.eq('universe_id', universe.id);
  }

  const { data: items, error } = await query;
  if (error) return json({ error: error.message }, { status: 500 });

  const totalVotes = (items ?? []).reduce((sum: number, i: { wins: number }) => sum + i.wins, 0);

  return json({ universes, items, totalVotes });
};

export const POST: RequestHandler = async ({ request }) => {
  requireAdminToken(request);
  const body = await request.json();
  const { name, slug, universe_id, image_url, tag_ids } = body;

  if (!name?.trim() || !slug?.trim()) {
    return json({ error: 'name and slug are required' }, { status: 400 });
  }

  const { data: item, error } = await supabaseAdmin
    .from('items')
    .insert({
      name: name.trim(),
      slug: slug.trim(),
      universe_id: universe_id || null,
      image_url: image_url?.trim() || null,
    })
    .select('id, name, slug, image_url, wins, appearances, is_active, universe_id, universes(name, slug), categories(name, slug)')
    .single();

  if (error) {
    if (error.code === '23505') {
      return json({ error: 'An item with this name already exists in this universe.' }, { status: 409 });
    }
    return json({ error: error.message }, { status: 500 });
  }

  if (tag_ids?.length) {
    const { error: tagInsertError } = await supabaseAdmin
      .from('item_tags')
      .insert(tag_ids.map((tag_id: string) => ({ item_id: item.id, tag_id })));
    if (tagInsertError) {
      return json({ error: `Item created but tags could not be attached: ${tagInsertError.message}` }, { status: 207 });
    }
  }

  const finalItem = { ...item, item_tags: (tag_ids ?? []).map((tag_id: string) => ({ tag_id })) };
  return json({ item: finalItem }, { status: 201 });
};

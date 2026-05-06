import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { requireAdminToken } from '$lib/server/admin-guard';
import { invalidatePoolCache } from '$lib/server/matchup-pool-cache';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = async ({ params, request }) => {
  requireAdminToken(request);
  const body = await request.json();
  const { matchup_tag_id } = body;
  const universeId = params.id;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabaseAdmin as any)
    .from('universes')
    .update({ matchup_tag_id: matchup_tag_id ?? null })
    .eq('id', universeId)
    .select('id, name, slug, matchup_tag_id')
    .single() as { data: { id: string; name: string; slug: string; matchup_tag_id: string | null } | null; error: { message: string } | null };

  if (error) return json({ error: error.message }, { status: 500 });

  // Bust the matchup pool cache so the next request picks up the new tag config
  if (data) invalidatePoolCache(data.slug);

  // Sync is_active based on the matchup tag filter
  if (matchup_tag_id) {
    // Get all item IDs in this universe that have the matchup tag
    const { data: taggedRows, error: tagErr } = await supabaseAdmin
      .from('item_tags')
      .select('item_id')
      .eq('tag_id', matchup_tag_id);

    if (tagErr) return json({ error: tagErr.message }, { status: 500 });

    const taggedIds = (taggedRows ?? []).map((r: { item_id: string }) => r.item_id);

    if (taggedIds.length > 0) {
      // Activate items with the tag
      const { error: activateErr } = await supabaseAdmin
        .from('items')
        .update({ is_active: true })
        .eq('universe_id', universeId)
        .in('id', taggedIds);
      if (activateErr) return json({ error: activateErr.message }, { status: 500 });

      // Deactivate items without the tag
      const { error: deactivateErr } = await supabaseAdmin
        .from('items')
        .update({ is_active: false })
        .eq('universe_id', universeId)
        .not('id', 'in', `(${taggedIds.join(',')})`);
      if (deactivateErr) return json({ error: deactivateErr.message }, { status: 500 });
    } else {
      // No items have this tag — deactivate all in universe
      const { error: deactivateAllErr } = await supabaseAdmin
        .from('items')
        .update({ is_active: false })
        .eq('universe_id', universeId);
      if (deactivateAllErr) return json({ error: deactivateAllErr.message }, { status: 500 });
    }
  } else {
    // No matchup tag filter — activate all items in the universe
    const { error: activateAllErr } = await supabaseAdmin
      .from('items')
      .update({ is_active: true })
      .eq('universe_id', universeId);
    if (activateAllErr) return json({ error: activateAllErr.message }, { status: 500 });
  }

  return json({ universe: data });
};

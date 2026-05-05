import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { requireAdminToken } from '$lib/server/admin-guard';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = async ({ params, request }) => {
  requireAdminToken(request);
  const body = await request.json();
  const { matchup_tag_id } = body;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabaseAdmin as any)
    .from('universes')
    .update({ matchup_tag_id: matchup_tag_id ?? null })
    .eq('id', params.id)
    .select('id, name, slug, matchup_tag_id')
    .single() as { data: { id: string; name: string; slug: string; matchup_tag_id: string | null } | null; error: { message: string } | null };

  if (error) return json({ error: error.message }, { status: 500 });
  return json({ universe: data });
};

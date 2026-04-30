import { error, json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { env } from '$env/dynamic/private';
import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ params, request }) => {
  const configuredAdminToken = env.DEV_ADMIN_TOKEN;
  const providedAdminToken = request.headers.get('x-admin-token');

  if (!configuredAdminToken) {
    throw error(500, 'DEV_ADMIN_TOKEN is not configured');
  }

  if (!providedAdminToken) {
    throw error(401, 'Missing admin token');
  }

  const configuredBuffer = Buffer.from(configuredAdminToken);
  const providedBuffer = Buffer.from(providedAdminToken);

  if (
    configuredBuffer.length !== providedBuffer.length ||
    !timingSafeEqual(configuredBuffer, providedBuffer)
  ) {
    throw error(403, 'Forbidden');
  }

  const { error: deleteError } = await supabaseAdmin
    .from('tags')
    .delete()
    .eq('id', params.tagId);

  if (deleteError) return json({ error: deleteError.message }, { status: 500 });
  return json({ ok: true });
};

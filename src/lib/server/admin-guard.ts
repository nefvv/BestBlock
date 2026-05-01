import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { timingSafeEqual } from 'node:crypto';

export function requireAdminToken(request: Request): void {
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
}

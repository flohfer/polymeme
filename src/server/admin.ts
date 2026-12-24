import type { Env } from './types.ts';
import { json, safeEqual } from './validate.ts';

/** Returns an error Response if the request is not authorised for /api/admin/*, otherwise null. */
export async function requireAdmin(request: Request, env: Env): Promise<Response | null> {
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 20) return json({ error: 'ADMIN_TOKEN is not configured (min. 20 characters)' }, 503);
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!(await safeEqual(token, env.ADMIN_TOKEN))) return json({ error: 'unauthorized' }, 401);
  return null;
}

import { requireAdmin } from '../../../src/server/admin.ts';
import type { Pending, PagesContext } from '../../../src/server/types.ts';
import { json } from '../../../src/server/validate.ts';

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const { keys } = await env.SUBMISSIONS.list({ prefix: 'meta:', limit: 100 });
  const items = (await Promise.all(keys.map((k) => env.SUBMISSIONS.get(k.name, 'json')))).filter(Boolean) as Pending[];
  items.sort((a, b) => a.ts - b.ts);
  return json({ items });
}

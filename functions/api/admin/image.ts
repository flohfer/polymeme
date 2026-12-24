import { requireAdmin } from '../../../src/server/admin.ts';
import type { Pending, PagesContext } from '../../../src/server/types.ts';
import { json } from '../../../src/server/validate.ts';

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: 'bad id' }, 400);
  const [meta, img] = await Promise.all([
    env.SUBMISSIONS.get(`meta:${id}`, 'json') as Promise<Pending | null>,
    env.SUBMISSIONS.get(`img:${id}`, 'arrayBuffer'),
  ]);
  if (!meta || !img) return json({ error: 'not found' }, 404);
  return new Response(img, {
    headers: {
      'content-type': meta.mime,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; sandbox",
    },
  });
}

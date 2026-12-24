import { requireAdmin } from '../../../src/server/admin.ts';
import { commitMeme } from '../../../src/server/github.ts';
import type { Pending, PagesContext } from '../../../src/server/types.ts';
import { json } from '../../../src/server/validate.ts';

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid json' }, 400);
  }
  const id = String(body?.id ?? '');
  const action = body?.action;
  if (!/^[0-9a-f-]{36}$/.test(id) || (action !== 'approve' && action !== 'reject')) {
    return json({ error: 'bad request' }, 400);
  }
  const meta = (await env.SUBMISSIONS.get(`meta:${id}`, 'json')) as Pending | null;
  if (!meta) return json({ error: 'not found (already handled?)' }, 404);

  let path: string | undefined;
  if (action === 'approve') {
    if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return json({ error: 'GITHUB_TOKEN / GITHUB_REPO not configured' }, 503);
    const img = await env.SUBMISSIONS.get(`img:${id}`, 'arrayBuffer');
    if (!img) return json({ error: 'image missing' }, 404);
    try {
      path = await commitMeme(
        { token: env.GITHUB_TOKEN, repo: env.GITHUB_REPO, branch: env.GITHUB_BRANCH },
        meta.category,
        meta.filename,
        new Uint8Array(img),
      );
    } catch (e) {
      // Keep the submission in the queue so the commit can be retried.
      // 424 instead of 502/5xx: Cloudflare replaces some 5xx bodies with its own plain-text error page.
      return json({ error: `Upload to GitHub failed: ${(e as Error).message}` }, 424);
    }
  }
  await Promise.all([env.SUBMISSIONS.delete(`meta:${id}`), env.SUBMISSIONS.delete(`img:${id}`)]);
  return json({ ok: true, path });
}

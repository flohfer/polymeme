import { screen, verifyTurnstile } from '../../src/server/moderate.ts';
import type { Env, Pending, PagesContext } from '../../src/server/types.ts';
import { MAX_BYTES, MAX_QUEUE, cleanCategory, cleanFilename, decide, json, sniffImage } from '../../src/server/validate.ts';

const TTL = 14 * 24 * 3600; // unreviewed submissions expire after 14 days

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!env.SUBMISSIONS || !env.SIGHTENGINE_USER || !env.SIGHTENGINE_SECRET) {
    return json({ error: 'Submissions are not configured yet.' }, 503);
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES + 64 * 1024) {
    return json({ error: 'File too large (max 8 MB).' }, 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: 'Invalid form data.' }, 400);
  }

  // 1. Bot check (free, cheap, runs before anything that costs quota).
  if (env.TURNSTILE_SECRET) {
    const token = form.get('cf-turnstile-response');
    const ok =
      typeof token === 'string' &&
      token.length > 0 &&
      (await verifyTurnstile(token, env.TURNSTILE_SECRET, request.headers.get('cf-connecting-ip')).catch(() => false));
    if (!ok) return json({ error: 'Bot check failed. Please reload and try again.' }, 403);
  }

  // 2. Input validation: trust only the bytes.
  const file = form.get('file');
  const category = cleanCategory(form.get('category'));
  if (!category) return json({ error: 'Please choose a category.' }, 400);
  if (!(file instanceof File)) return json({ error: 'Please choose an image.' }, 400);
  if (file.size === 0 || file.size > MAX_BYTES) return json({ error: 'File too large (max 8 MB).' }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) return json({ error: 'Only png, jpg, webp and gif images are allowed.' }, 415);

  // 3. Queue cap: the cheapest spam protection, checked before the metered moderation call.
  const existing = await env.SUBMISSIONS.list({ prefix: 'meta:', limit: MAX_QUEUE });
  if (existing.keys.length >= MAX_QUEUE) {
    return json({ error: 'The review queue is full right now. Please try again later.' }, 429);
  }

  // 4. Automatic pre-review. Fail closed: if the check cannot run, nothing is queued.
  let verdict;
  try {
    verdict = decide(await screen(bytes, type.mime, env.SIGHTENGINE_USER, env.SIGHTENGINE_SECRET));
  } catch {
    return json({ error: 'The automatic check is unavailable. Please try again later.' }, 503);
  }
  if (verdict.action === 'reject') {
    return json({ error: `Rejected by the automatic check (${verdict.reason}).` }, 422);
  }

  // 5. Queue for human review. Image bytes and metadata are stored separately.
  const id = crypto.randomUUID();
  const meta: Pending = {
    id,
    category,
    filename: cleanFilename(file.name, type.ext),
    mime: type.mime,
    size: bytes.length,
    ts: Date.now(),
    flags: verdict.flags,
  };
  await env.SUBMISSIONS.put(`img:${id}`, bytes.buffer as ArrayBuffer, { expirationTtl: TTL });
  await env.SUBMISSIONS.put(`meta:${id}`, JSON.stringify(meta), { expirationTtl: TTL });
  return json({ ok: true });
}

export function onRequest(): Response {
  return json({ error: 'Method not allowed' }, 405);
}

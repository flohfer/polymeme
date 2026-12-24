import type { Scores } from './validate.ts';

/** Screens an image with Sightengine (free plan: 2,000 operations per month, max 500 per day). Throws on any failure. */
export async function screen(bytes: Uint8Array, mime: string, user: string, secret: string): Promise<Scores> {
  const form = new FormData();
  form.set('media', new Blob([bytes], { type: mime }), 'upload');
  form.set('models', 'nudity-2.1,gore-2.0');
  form.set('api_user', user);
  form.set('api_secret', secret);
  const res = await fetch('https://api.sightengine.com/1.0/check.json', { method: 'POST', body: form });
  if (!res.ok) throw new Error(`sightengine http ${res.status}`);
  const data: any = await res.json();
  if (data?.status !== 'success') throw new Error('sightengine error');
  const n = data.nudity ?? {};
  const g = data.gore ?? {};
  const num = (v: unknown) => (typeof v === 'number' ? v : NaN);
  const scores: Scores = {
    sexual_activity: num(n.sexual_activity),
    sexual_display: num(n.sexual_display),
    erotica: num(n.erotica),
    very_suggestive: num(n.very_suggestive),
    gore: num(g.prob),
  };
  // Fail closed: a response without the expected numbers must never count as "clean".
  if (Object.values(scores).some((v) => Number.isNaN(v))) throw new Error('sightengine: unexpected response shape');
  return scores;
}

/** Verifies a Cloudflare Turnstile token. */
export async function verifyTurnstile(token: string, secret: string, ip: string | null): Promise<boolean> {
  const body = new FormData();
  body.set('secret', secret);
  body.set('response', token);
  if (ip) body.set('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  if (!res.ok) return false;
  const data: any = await res.json();
  return data?.success === true;
}

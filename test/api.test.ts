import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { onRequestPost as decide } from '../functions/api/admin/decide.ts';
import { onRequestGet as image } from '../functions/api/admin/image.ts';
import { onRequestGet as queue } from '../functions/api/admin/queue.ts';
import { onRequestPost as submit } from '../functions/api/submit.ts';
import { cleanCategory, cleanFilename, decide as verdict, sniffImage } from '../src/server/validate.ts';

// ---- helpers --------------------------------------------------------------
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 1, 2, 3, 4]);
const clean = { nudity: { sexual_activity: 0.01, sexual_display: 0.01, erotica: 0.01, very_suggestive: 0.01 }, gore: { prob: 0.01 } };

class FakeKV {
  m = new Map<string, string | ArrayBuffer>();
  async get(k: string, t: string) {
    const v = this.m.get(k);
    if (v === undefined) return null;
    return t === 'json' ? JSON.parse(v as string) : v;
  }
  async put(k: string, v: string | ArrayBuffer) { this.m.set(k, v); }
  async delete(k: string) { this.m.delete(k); }
  async list({ prefix = '', limit = 1000 }) {
    return { keys: [...this.m.keys()].filter((k) => k.startsWith(prefix)).slice(0, limit).map((name) => ({ name })) };
  }
}

let kv: FakeKV;
let env: any;
let calls: { url: string; init?: any }[];
let sight: () => Response;
let codeberg: (n: number) => Response;
let committed = 0;

beforeEach(() => {
  kv = new FakeKV();
  env = {
    SUBMISSIONS: kv, ADMIN_TOKEN: 'a'.repeat(24), SIGHTENGINE_USER: 'u', SIGHTENGINE_SECRET: 's',
    GITHUB_TOKEN: 't', GITHUB_REPO: 'jstreitb/polymeme',
  };
  calls = [];
  committed = 0;
  sight = () => Response.json({ status: 'success', ...clean });
  codeberg = () => new Response('{}', { status: 201 });
  globalThis.fetch = (async (url: any, init?: any) => {
    calls.push({ url: String(url), init });
    if (String(url).includes('sightengine')) return sight();
    if (String(url).includes('turnstile')) return Response.json({ success: false });
    if (String(url).includes('api.github.com')) return codeberg(++committed);
    throw new Error('unexpected fetch ' + url);
  }) as any;
});

function submission(opts: { bytes?: Uint8Array; category?: string; name?: string } = {}) {
  const f = new FormData();
  f.set('file', new File([opts.bytes ?? PNG], opts.name ?? 'funny.png', { type: 'image/png' }));
  f.set('category', opts.category ?? 'Random');
  return new Request('https://x/api/submit', { method: 'POST', body: f });
}
const admin = (path: string, init: any = {}) =>
  new Request('https://x' + path, { ...init, headers: { authorization: 'Bearer ' + 'a'.repeat(24), 'content-type': 'application/json' } });

// ---- validate -------------------------------------------------------------
test('sniffImage detects real types and rejects others', () => {
  assert.equal(sniffImage(PNG)?.ext, 'png');
  assert.equal(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))?.ext, 'jpg');
  assert.equal(sniffImage(new TextEncoder().encode('GIF89a......'))?.ext, 'gif');
  assert.equal(sniffImage(new TextEncoder().encode('RIFF....WEBPxxxx'))?.ext, 'webp');
  assert.equal(sniffImage(new TextEncoder().encode('<svg onload=alert(1)></svg>')), null);
  assert.equal(sniffImage(new TextEncoder().encode('<html>............')), null);
});

test('cleanCategory blocks path tricks', () => {
  assert.equal(cleanCategory('Random'), 'Random');
  assert.equal(cleanCategory('Wyvest memes'), 'Wyvest memes');
  for (const bad of ['../x', 'a/b', '..', '.', '', 'x'.repeat(41), 'a.b', 5, null]) assert.equal(cleanCategory(bad), null);
});

test('cleanFilename sanitises and forces the sniffed extension', () => {
  assert.equal(cleanFilename('my meme (1).png', 'png'), 'my meme (1).png');
  assert.equal(cleanFilename('../../etc/passwd.php', 'png'), 'passwd.png');
  assert.equal(cleanFilename('a#b&c%d.gif', 'gif'), 'a-b-c-d.gif');
  assert.equal(cleanFilename('...', 'jpg'), 'meme.jpg');
  assert.equal(cleanFilename(undefined, 'webp'), 'meme.webp');
});

test('decide: rejects explicit/gore, flags borderline, queues clean', () => {
  const base = { sexual_activity: 0, sexual_display: 0, erotica: 0, very_suggestive: 0, gore: 0 };
  assert.equal(verdict({ ...base, sexual_display: 0.9 }).action, 'reject');
  assert.equal(verdict({ ...base, gore: 0.8 }).action, 'reject');
  const v = verdict({ ...base, gore: 0.3 });
  assert.deepEqual(v, { action: 'queue', flags: ['possible gore'] });
  assert.deepEqual(verdict(base), { action: 'queue', flags: [] });
});

// ---- submit ---------------------------------------------------------------
test('clean image is queued, nothing else happens', async () => {
  const res = await submit({ request: submission(), env });
  assert.equal(res.status, 200);
  assert.equal([...kv.m.keys()].filter((k) => k.startsWith('meta:')).length, 1);
  assert.equal([...kv.m.keys()].filter((k) => k.startsWith('img:')).length, 1);
  assert.equal(calls.filter((c) => c.url.includes('api.github.com')).length, 0);
});

test('explicit image is rejected and NOT stored', async () => {
  sight = () => Response.json({ status: 'success', nudity: { ...clean.nudity, sexual_display: 0.95 }, gore: clean.gore });
  const res = await submit({ request: submission(), env });
  assert.equal(res.status, 422);
  assert.equal(kv.m.size, 0);
});

test('gore is rejected and NOT stored', async () => {
  sight = () => Response.json({ status: 'success', nudity: clean.nudity, gore: { prob: 0.9 } });
  assert.equal((await submit({ request: submission(), env })).status, 422);
  assert.equal(kv.m.size, 0);
});

test('moderation outage fails closed', async () => {
  sight = () => new Response('boom', { status: 500 });
  assert.equal((await submit({ request: submission(), env })).status, 503);
  sight = () => Response.json({ status: 'success' }); // missing fields must not count as clean
  assert.equal((await submit({ request: submission(), env })).status, 503);
  assert.equal(kv.m.size, 0);
});

test('non-images and bad categories never reach moderation', async () => {
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  assert.equal((await submit({ request: submission({ bytes: svg, name: 'x.png' }), env })).status, 415);
  assert.equal((await submit({ request: submission({ category: '../x' }), env })).status, 400);
  assert.equal(calls.length, 0);
});

test('full queue returns 429 before spending moderation quota', async () => {
  for (let i = 0; i < 50; i++) kv.m.set(`meta:${i}`, '{}');
  assert.equal((await submit({ request: submission(), env })).status, 429);
  assert.equal(calls.length, 0);
});

test('turnstile is enforced when configured', async () => {
  env.TURNSTILE_SECRET = 'ts';
  assert.equal((await submit({ request: submission(), env })).status, 403);
  assert.equal(calls.filter((c) => c.url.includes('sightengine')).length, 0);
});

// ---- admin ----------------------------------------------------------------
test('admin routes require the token', async () => {
  const bad = new Request('https://x/api/admin/queue', { headers: { authorization: 'Bearer nope' } });
  assert.equal((await queue({ request: bad, env })).status, 401);
  assert.equal((await queue({ request: new Request('https://x/api/admin/queue'), env })).status, 401);
  env.ADMIN_TOKEN = 'short';
  assert.equal((await queue({ request: admin('/api/admin/queue'), env })).status, 503);
});

async function queued() {
  await submit({ request: submission({ name: 'funny.png' }), env });
  const { items } = await (await queue({ request: admin('/api/admin/queue'), env })).json() as any;
  return items[0];
}

test('queue lists items and serves the image with safe headers', async () => {
  const it = await queued();
  assert.equal(it.category, 'Random');
  const res = await image({ request: admin('/api/admin/image?id=' + it.id), env });
  assert.equal(res.headers.get('content-type'), 'image/png');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await image({ request: admin('/api/admin/image?id=../../x'), env })).status, 400);
});

test('approve commits to GitHub, retries on name clash, then clears the queue', async () => {
  const it = await queued();
  codeberg = (n) => new Response('{}', { status: n === 1 ? 422 : 201 });
  const res = await decide({ request: admin('/api/admin/decide', { method: 'POST', body: JSON.stringify({ id: it.id, action: 'approve' }) }), env });
  assert.equal(res.status, 200);
  assert.equal((await res.json() as any).path, 'public/memes/Random/funny-2.png');
  const urls = calls.filter((c) => c.url.includes('api.github.com')).map((c) => c.url);
  assert.equal(urls[1], 'https://api.github.com/repos/jstreitb/polymeme/contents/public/memes/Random/funny-2.png');
  assert.equal(kv.m.size, 0);
  assert.equal(calls.find((c) => c.url.includes('api.github.com'))!.init.headers.authorization, 'Bearer t');
});

test('failed GitHub upload keeps the submission queued', async () => {
  const it = await queued();
  codeberg = () => new Response('no', { status: 500 });
  const res = await decide({ request: admin('/api/admin/decide', { method: 'POST', body: JSON.stringify({ id: it.id, action: 'approve' }) }), env });
  assert.equal(res.status, 424);
  assert.equal([...kv.m.keys()].filter((k) => k.startsWith('meta:')).length, 1);
});

test('reject deletes without touching GitHub', async () => {
  const it = await queued();
  const res = await decide({ request: admin('/api/admin/decide', { method: 'POST', body: JSON.stringify({ id: it.id, action: 'reject' }) }), env });
  assert.equal(res.status, 200);
  assert.equal(kv.m.size, 0);
  assert.equal(calls.filter((c) => c.url.includes('api.github.com')).length, 0);
});

// Pure helpers shared by the submit/admin API routes. No platform APIs, so they are unit-testable in Node.

export const MAX_BYTES = 8 * 1024 * 1024;
export const MAX_QUEUE = 50;

export interface Sniffed {
  ext: 'png' | 'jpg' | 'gif' | 'webp';
  mime: 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp';
}

const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to));

/** Detects the real image type from magic bytes. The client-supplied name and MIME type are never trusted. */
export function sniffImage(b: Uint8Array): Sniffed | null {
  if (b.length < 12) return null;
  if (b[0] === 0x89 && ascii(b, 1, 4) === 'PNG') return { ext: 'png', mime: 'image/png' };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (ascii(b, 0, 4) === 'GIF8') return { ext: 'gif', mime: 'image/gif' };
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
}

/** Folder-safe category: letters, digits, space, underscore, hyphen. No dots or slashes, so no path traversal. */
export function cleanCategory(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const s = input.normalize('NFC').trim();
  return /^[\p{L}\p{N} _-]{1,40}$/u.test(s) ? s : null;
}

/** Safe file name: keeps letters/digits/space/._-(), replaces everything else, extension comes from the sniffed type. */
export function cleanFilename(original: unknown, ext: string): string {
  let base = typeof original === 'string' ? original.normalize('NFC') : '';
  base = base.split(/[\\/]/).pop() ?? '';
  base = base.replace(/\.[A-Za-z0-9]{1,5}$/, '');
  base = base
    .replace(/[^\p{L}\p{N} ._()-]/gu, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/-{2,}/g, '-')
    .replace(/^[.\s-]+|[.\s-]+$/g, '')
    .slice(0, 80)
    .trim();
  return `${base || 'meme'}.${ext}`;
}

/** "name.png" -> "name-2.png" */
export function withSuffix(filename: string, n: number): string {
  const i = filename.lastIndexOf('.');
  return `${filename.slice(0, i)}-${n}${filename.slice(i)}`;
}

export interface Scores {
  sexual_activity: number;
  sexual_display: number;
  erotica: number;
  very_suggestive: number;
  gore: number;
}

export type Verdict = { action: 'reject'; reason: string } | { action: 'queue'; flags: string[] };

/** Auto-reject clear violations; queue everything else, flagging borderline cases for the human reviewer. */
export function decide(s: Scores): Verdict {
  if (s.sexual_activity >= 0.5 || s.sexual_display >= 0.5 || s.erotica >= 0.7) {
    return { action: 'reject', reason: 'nudity' };
  }
  if (s.gore >= 0.6) return { action: 'reject', reason: 'graphic content' };
  const flags: string[] = [];
  if (s.very_suggestive >= 0.5) flags.push('suggestive');
  if (s.gore >= 0.25) flags.push('possible gore');
  if (s.erotica >= 0.3 || s.sexual_display >= 0.3) flags.push('possible nudity');
  return { action: 'queue', flags };
}

/** Constant-time string comparison (compares SHA-256 digests so lengths do not leak). */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const x = new Uint8Array(da);
  const y = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

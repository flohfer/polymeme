import { withSuffix } from './validate.ts';

function b64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/**
 * Commits public/memes/<category>/<filename> to the Codeberg repo (Forgejo contents API).
 * If the name is taken, tries name-2, name-3, ... Returns the final repo path.
 */
export async function commitMeme(
  opts: { token: string; repo: string; branch?: string },
  category: string,
  filename: string,
  bytes: Uint8Array,
): Promise<string> {
  const content = b64(bytes);
  for (let n = 1; n <= 6; n++) {
    const name = n === 1 ? filename : withSuffix(filename, n);
    const path = `public/memes/${category}/${name}`;
    const url = `https://codeberg.org/api/v1/repos/${opts.repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { authorization: `token ${opts.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        content,
        message: `Add meme: ${category}/${name}`,
        ...(opts.branch ? { branch: opts.branch } : {}),
      }),
    });
    if (res.status === 201 || res.status === 200) return path;
    // 409/422: file already exists. Anything else is a real failure.
    if (res.status !== 409 && res.status !== 422) throw new Error(`codeberg http ${res.status}`);
  }
  throw new Error('codeberg: could not find a free file name');
}

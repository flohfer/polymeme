import { withSuffix } from './validate.ts';

function b64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/**
 * Commits public/memes/<category>/<filename> to a GitHub repo (contents API).
 * GitHub is used because Codeberg blocks requests coming from Cloudflare's network.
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
    const url = `https://api.github.com/repos/${opts.repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;
    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        authorization: `Bearer ${opts.token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'polymeme',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        message: `Add meme: ${category}/${name}`,
        content,
        ...(opts.branch ? { branch: opts.branch } : {}),
      }),
    });
    if (res.status === 201 || res.status === 200) return path;
    // 422: the file already exists (a sha would be required to overwrite). Anything else is a real failure.
    if (res.status !== 422) {
      const detail = (await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200);
      throw new Error(`github http ${res.status}: ${detail}`);
    }
  }
  throw new Error('github: could not find a free file name');
}

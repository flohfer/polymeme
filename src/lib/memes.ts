import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { readSize } from './imagesize';

export interface Meme {
  category: string;
  file: string;
  /** Percent-encoded site-relative URL, e.g. /memes/owner/my%20meme.png */
  url: string;
  /** Absolute URL built from the configured site */
  abs: string;
  width: number | null;
  height: number | null;
}

const EXT = /\.(png|jpe?g|webp|gif)$/i;
// encodeURIComponent leaves ! ' ( ) * alone; encode them too so links survive Markdown/chat parsers.
const enc = (s: string) =>
  encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const byName = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' }) || (a < b ? -1 : 1);

/** Reads public/memes/<category>/<file> at build time. Each folder is a category. */
export function loadMemes(site: string): { categories: string[]; memes: Meme[] } {
  const root = path.join(process.cwd(), 'public', 'memes');
  let dirs: string[] = [];
  try {
    dirs = readdirSync(root, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
      .map((d) => d.name)
      .sort(byName);
  } catch {
    // no memes folder: empty gallery
  }
  const origin = site.replace(/\/+$/, '');
  const memes: Meme[] = [];
  const categories: string[] = [];
  for (const category of dirs) {
    const files = readdirSync(path.join(root, category), { withFileTypes: true })
      .filter((f) => f.isFile() && !f.name.startsWith('.') && EXT.test(f.name))
      .map((f) => f.name)
      .sort(byName);
    if (!files.length) continue;
    categories.push(category);
    for (const file of files) {
      const rel = `/memes/${enc(category)}/${enc(file)}`;
      const size = readSize(readFileSync(path.join(root, category, file)));
      memes.push({
        category,
        file,
        url: rel,
        abs: origin + rel,
        width: size?.width ?? null,
        height: size?.height ?? null,
      });
    }
  }
  return { categories, memes };
}

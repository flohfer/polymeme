import { defineConfig } from 'astro/config';

// Fully static output. Files in public/ (including public/memes/) are copied
// to dist/ byte-for-byte: no hashing, no renaming, no processing.
export default defineConfig({
  site: 'https://poly.rickroll.gay',
  output: 'static',
  base: '/',
  trailingSlash: 'ignore',
});

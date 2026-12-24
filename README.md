# Polymeme

Static meme gallery for the Polyfrost Discord (Astro, plain CSS, no backend). Needs Node >= 22.23.4.

- **Add memes:** drop files into `public/memes/<category>/` (png, jpg, jpeg, webp, gif). The folder name is the category label.
- **Build:** `npm install && npm run build` (output in `dist/`; `npm run dev` for local work).
- **Deploy:** serve `dist/` as static files at https://poly.rickroll.gay (set in `astro.config.mjs`).
- **Verify a live link** (expect 200 and an `image/*` content-type):
  `curl -I https://poly.rickroll.gay/memes/<category>/<file>`
- `public/` is copied untouched (no hashing/renaming); special characters are percent-encoded in links.
- `astro preview` can 404 on filenames containing `#` or `&` (preview-server quirk), so verify on the real host with `curl -I`.
- Gallery order is column-first (CSS columns masonry). Fonts: Poppins, SIL OFL 1.1, see `public/fonts/OFL.txt`.

# Polymeme

A small meme gallery for the Polyfrost Discord community: filter by category, click for a viewer with **Download** and **Copy link**,
and let people **submit** new memes that are screened automatically and approved by hand. Static [Astro](https://astro.build) site,
plain CSS, a little vanilla JS, and a few Cloudflare Pages Functions for submissions. Live at https://poly.rickroll.gay.

Unofficial fan project, not affiliated with or endorsed by Polyfrost. Visual style is inspired by OneClient.

## Quick start

- **Add memes:** drop files into `public/memes/<category>/` (png, jpg, jpeg, webp, gif). The folder name is the category label.
- **Build / test:** `npm install && npm run build` (output in `dist/`), `npm test` for the API tests. Needs Node >= 22.23.4.
- **Submissions:** visitors use "+ Submit"; images are screened automatically, then you approve them at `/admin`.
- **Deploy:** step by step in [docs/DEPLOY.md](docs/DEPLOY.md) (Cloudflare Pages from GitHub, KV, secrets).
- **Verify a live link** (expect 200 and an `image/*` content-type):
  `curl -I https://poly.rickroll.gay/memes/<category>/<file>`
- `public/` is copied untouched (no hashing/renaming); special characters are percent-encoded in links.
- `astro preview` can 404 on filenames containing `#` or `&` (preview-server quirk), so verify on the real host with `curl -I`.

## How it works

```
src/pages/index.astro     gallery, filters, viewer, submit dialog
src/pages/admin.astro     private review page (needs the admin token)
src/lib/                  build-time scan of public/memes, image size reader
src/server/               validation, moderation, GitHub commit (pure, unit-tested)
functions/api/            Cloudflare Pages Functions: submit, admin/queue, admin/image, admin/decide
test/                     node:test suite for the API (fake KV, stubbed network)
docs/                     DEPLOY.md, DESIGN.md, CONTENT.md
```

Submission flow: Turnstile bot check, magic-byte type check, queue cap, Sightengine screening (nudity and gore are rejected, borderline
images are flagged), private KV queue, manual approval at `/admin`, commit to the GitHub repo, rebuild. No Discord webhook, nothing is pushed to anyone.

## Contributing, security, license

- Contributions are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities as described in [SECURITY.md](SECURITY.md).
- **Code:** [MIT](LICENSE).
- **Memes** in `public/memes/` are third-party content and are **not** covered by the MIT license. See [docs/CONTENT.md](docs/CONTENT.md) for ownership and takedowns.
- **Font:** Poppins, SIL Open Font License 1.1, see `public/fonts/OFL.txt`.

# Contributing

Thanks for helping! Small, focused changes are easiest to review.

## Adding memes

- Easiest: use **+ Submit** on the site; it is screened and then reviewed by the maintainer.
- Or open a pull request that adds files to `public/memes/<category>/`. Read [docs/CONTENT.md](docs/CONTENT.md) first.
  Only add memes you are allowed to share. Keep file names simple (letters, digits, spaces, `._-()`).

## Code changes

1. Needs Node >= 22.23.4. `npm install`, then `npm run dev` for local work.
2. Run `npm run build` (must finish without warnings) and `npm test` before opening a pull request.
3. Keep it small: the site intentionally has no framework, no database, no search, no extra pages. Please open an issue before adding features.
4. Style: plain CSS in `src/styles/global.css`, vanilla JS, English comments. Server code in `src/server/` stays free of platform APIs where possible so it can be unit-tested.

## Testing the API locally

See the last bullet in [docs/DEPLOY.md](docs/DEPLOY.md). The tests in `test/` need no credentials; they use a fake KV store and stub all network calls.
By contributing you agree that your code is released under the MIT license of this project.

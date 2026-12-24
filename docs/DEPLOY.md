# Deploying Polymeme (step by step)

Everything is free. Flow: **visitor submits -> Turnstile + type check + Sightengine screening -> private queue (Cloudflare KV)
-> you approve at /admin -> the file is committed to GitHub -> Cloudflare Pages rebuilds -> live in about a minute.**
Nothing is pushed to you (no webhook, no pings); open `/admin` when you feel like it.

Why GitHub and not Codeberg for the deploy repo? Codeberg answers `403 Access denied` to every request from Cloudflare's network,
so Cloudflare Functions cannot commit there, and Cloudflare Pages cannot build from Codeberg either. GitHub works for both.
Codeberg remains the public home of the code; see "Keeping Codeberg in sync" below.

## 1. Collect the keys

1. **Sightengine** (nudity + gore screening): sign up at sightengine.com, create an API project, note the *API user* and *API secret*.
   Free plan: 2,000 operations per month (max 500 per day); each image uses 2, so about 1,000 submissions a month.
2. **GitHub repo + token:** create an empty repo (e.g. `polymeme`). Then Settings -> Developer settings -> Fine-grained tokens:
   only that repository, permission *Contents: Read and write*. Copy the token.
3. **Admin token:** any random string of at least 20 characters (for example `head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n'`).
4. **Turnstile** (bot check): Cloudflare dashboard -> Turnstile -> Add widget for your hostname, mode *Managed*. Note site key and secret.

## 2. Put the code on GitHub

```sh
git remote add github git@github.com:<you>/polymeme.git
git push github main
```

## 3. Cloudflare Pages project (Git integration)

1. Workers & Pages -> Create -> **Pages** -> Connect to Git -> authorise GitHub -> pick the repo.
2. Build command `npm run build`, output directory `dist`.
3. Variables (Production): `NODE_VERSION` = `22.23.4` and `PUBLIC_TURNSTILE_SITEKEY` = your site key. Deploy.
4. Storage & databases -> KV -> create a namespace. Pages project -> Settings -> Bindings -> KV namespace, variable name `SUBMISSIONS`.
5. Settings -> Variables and Secrets (Production), type *Secret*:

| Name | Value |
|---|---|
| `ADMIN_TOKEN` | your admin token |
| `SIGHTENGINE_USER` / `SIGHTENGINE_SECRET` | from step 1.1 |
| `GITHUB_TOKEN` | the fine-grained token |
| `GITHUB_REPO` | `<you>/polymeme` |
| `TURNSTILE_SECRET` | the Turnstile secret key |

6. Custom domain: project -> Custom domains. The DNS record must be a proxied CNAME to `<project>.pages.dev`.
7. Bindings and variables apply to new deployments: Deployments -> Retry deployment (or push a commit).

## 4. Test it

1. Click **+ Submit** on the site and upload a harmless image. Expect "Your meme is waiting for review".
2. Open `/admin`, enter the admin token, click **Approve**. A commit "Add meme: ..." appears on GitHub and Pages rebuilds.
3. `curl -I https://<your-domain>/memes/<category>/<file>` returns `200` and `content-type: image/*`.

## Keeping Codeberg in sync

Approved memes land on GitHub. `.github/workflows/mirror.yml` mirrors every push to Codeberg automatically once the GitHub secret `CODEBERG_TOKEN` is set (Codeberg token with repository read/write). Never commit directly on Codeberg, or the mirror push will be rejected. Manual alternative:

```sh
git pull github main && git push origin main
```

## Making Discord embeds work

Files are served with `200`, the correct `image/*` type and no redirect, also for Discord's crawler user agent. If a pasted link still shows no preview:

1. Cloudflare -> Security -> Bots: turn off *Bot Fight Mode*. Check *WAF -> Security events* for blocked requests from Discord.
2. Scrape Shield: *Hotlink Protection* off. Speed -> Optimization: *Polish* and *Mirage* off.
3. Discord: the person pasting needs *Embed Links* in that channel (a channel override can deny it), and User Settings -> Chat ->
   *Show website preview info from links pasted into chat* must be on.
4. Compare with a known-good image link (any `cdn.discordapp.com` image) in the same channel. If that embeds and ours does not, the problem
   is the domain or Cloudflare; if neither embeds, it is a Discord permission or setting.
5. Discord caches failed previews. After a fix, test with a fresh link, e.g. add `?v=2`.

## Limits and notes

- Pending submissions expire after 14 days; the queue holds at most 50.
- Automatic checks reject explicit nudity and graphic gore and flag borderline images (shown as a warning in `/admin`).
  Sightengine only analyses the first frame of an animated GIF, so look at GIFs yourself before approving.
- Direct upload instead of Git integration: `./scripts/deploy.sh` (needs `npx wrangler login` and `.env.production`, see `.env.example`).
  Without Git integration, Approve commits to GitHub but the site only updates after you run the script.
- Local API testing: `cp .dev.vars.example .dev.vars`, fill it in, `npm run build`, `npx wrangler pages dev dist --kv SUBMISSIONS`.

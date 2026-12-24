# Deploying Polymeme (step by step)

Everything below is free. Flow: **visitor submits -> Turnstile + type check + Sightengine screening -> private queue (Cloudflare KV)
-> you approve at /admin -> file is committed to Codeberg -> mirrored to GitHub -> Cloudflare Pages rebuilds -> live.**
Nothing is pushed to you (no webhook, no pings); you open `/admin` when you feel like it.

Cloudflare Pages cannot build from Codeberg directly, so a GitHub mirror is used only as the build source.

## 1. Collect the keys (about 10 minutes)

1. **Sightengine** (nudity + gore screening): sign up at sightengine.com, create an API project, note the *API user* and *API secret*.
   Free plan: 2,000 operations per month (max 500 per day); each image uses 2 operations (nudity + gore), so about 1,000 submissions a month.
2. **Codeberg token:** Codeberg -> Settings -> Applications -> Generate New Token, permission *repository: Read and Write*. Copy it.
3. **Admin token:** run `openssl rand -hex 24` and keep the output. This is your `/admin` password.
4. **Turnstile (bot check, strongly recommended):** Cloudflare dashboard -> Turnstile -> Add widget -> hostname `poly.rickroll.gay`,
   mode *Managed*. Note the *site key* and *secret key*.

## 2. GitHub mirror (build source)

1. Create an empty GitHub repo, e.g. `polymeme` (no README).
2. GitHub -> Settings -> Developer settings -> Fine-grained tokens: access to that repo only, *Contents: Read and write*.
3. Codeberg repo `jstreitb/polymeme` -> Settings -> Repository -> Mirror settings -> **Push mirror**:
   URL `https://github.com/<you>/polymeme.git`, your GitHub user name, the token as password,
   tick *Synchronize when commits are pushed*, add it, then click the sync button once.
   Check that the code shows up on GitHub.

## 3. Cloudflare Pages project

1. Workers & Pages -> Create -> Pages -> **Connect to Git** -> pick the GitHub repo.
2. Build command `npm run build`, output directory `dist`.
3. Environment variables (Production): `NODE_VERSION` = `22.23.4`, `PUBLIC_TURNSTILE_SITEKEY` = your site key. Save and deploy.
4. Custom domain: project -> Custom domains -> `poly.rickroll.gay` (skip if already done).

## 4. Review queue storage (KV)

1. Storage & databases -> KV -> Create namespace `polymeme-submissions`.
2. Pages project -> Settings -> Bindings -> Add -> **KV namespace**: variable name `SUBMISSIONS`, pick the namespace.

## 5. Secrets

Pages project -> Settings -> Variables and Secrets -> add as *Secret* (Production):

| Name | Value |
|---|---|
| `ADMIN_TOKEN` | the token from step 1.3 (min. 20 characters) |
| `SIGHTENGINE_USER` / `SIGHTENGINE_SECRET` | from step 1.1 |
| `CODEBERG_TOKEN` | from step 1.2 |
| `CODEBERG_REPO` | `jstreitb/polymeme` |
| `TURNSTILE_SECRET` | the Turnstile secret key |

Bindings and variables only apply to new deployments: **Deployments -> Retry deployment** (or push a commit).

## 6. Test it

1. Open the site, click **+ Submit**, upload a harmless image. You should see "Your meme is waiting for review".
2. Open `https://poly.rickroll.gay/admin`, enter the admin token, check the image, click **Approve**.
3. A commit "Add meme: ..." appears on Codeberg, the mirror pushes it to GitHub, Pages rebuilds (about a minute), the meme is live.
   If the mirror seems slow, click the sync button in the Codeberg mirror settings.
4. `curl -I https://poly.rickroll.gay/memes/<category>/<file>` -> `200` and `content-type: image/*`.

## 7. Making Discord embeds work

Server side the files are fine (200, correct `image/*`, no redirect, also for Discord's crawler user agent). If a pasted link still
shows no preview, check in this order:

1. **Cloudflare -> Security -> Bots:** turn off *Bot Fight Mode*. Check *WAF -> Security events* for blocked requests from Discord.
2. **Cloudflare -> Scrape Shield:** *Hotlink Protection* off. **Speed -> Optimization:** *Polish* and *Mirage* off.
3. **Discord channel permissions:** the person pasting needs *Embed Links* in that channel (a channel override can deny it
   even if their role allows it). Also User Settings -> Chat -> *Show website preview info from links pasted into chat* must be on.
4. **Comparison test:** paste a known-good image link (any `cdn.discordapp.com` image) in the same channel. If that embeds and ours
   does not, the problem is the domain or Cloudflare; if neither embeds, it is a Discord permission or setting.
5. Discord caches failed previews. After a fix, test with a fresh link, e.g. add `?v=2` to the URL.

## Limits and notes

- Pending submissions expire after 14 days; the queue holds at most 50.
- Automatic checks reject explicit nudity and graphic gore, and flag borderline images (shown as a warning in `/admin`).
  Sightengine only analyses the first frame of an animated GIF, so look at GIFs yourself before approving.
- Local API testing: `cp .dev.vars.example .dev.vars`, fill it in, `npm run build`, `npx wrangler pages dev dist --kv SUBMISSIONS`.

## Quick path used by the maintainer (direct upload with Wrangler)

The live site is a Cloudflare Pages project named `polymeme` deployed with Wrangler instead of Git integration:

- `npx wrangler login` once, then `./scripts/deploy.sh` pulls the repo (including memes approved at `/admin`), builds and deploys.
- `.env.production` holds the public Turnstile site key (public by design). Forks must replace it with their own key.
- The KV binding `SUBMISSIONS` and the secrets live on the Pages project (Settings -> Bindings / Variables and Secrets).
- Missing secrets for submissions to work: `SIGHTENGINE_USER`, `SIGHTENGINE_SECRET`, `CODEBERG_TOKEN`
  (`npx wrangler pages secret put NAME --project-name polymeme`).
- DNS: `poly` must be a proxied CNAME to `polymeme.pages.dev`.
- Auto-deploy after Approve needs the Git integration from the sections above; without it, run `./scripts/deploy.sh` after approving.

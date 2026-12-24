#!/usr/bin/env bash
# Manual deploy to Cloudflare Pages (only needed with direct upload; Git integration deploys on every push).
# Pull the latest memes first, e.g. `git pull github main`. Needs Node >= 22.23.4 and a one-time `npx wrangler login`.
# Put PUBLIC_TURNSTILE_SITEKEY in .env.production (git-ignored, see .env.example).
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci
npm run build
npx --yes wrangler@latest pages deploy dist --project-name polymeme --branch main --commit-dirty=true

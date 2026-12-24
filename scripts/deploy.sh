#!/usr/bin/env bash
# Pull the latest code and memes (e.g. approved submissions on Codeberg), build, and deploy to Cloudflare Pages.
# Needs Node >= 22.23.4 and a one-time `npx wrangler login`.
set -euo pipefail
cd "$(dirname "$0")/.."
git pull --ff-only
npm ci
npm run build
npx --yes wrangler@latest pages deploy dist --project-name polymeme --branch main --commit-dirty=true

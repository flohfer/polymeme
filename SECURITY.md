# Security policy

## Reporting a vulnerability

Please do **not** open a public issue with exploit details. Contact the maintainer through the contact options on
https://codeberg.org/jstreitb, or open a public issue that only says you have a security report and ask for a private channel.
You will get a reply as soon as possible; please allow a reasonable time to fix the issue before disclosing it.

## Scope and design notes

- Secrets (`ADMIN_TOKEN`, `SIGHTENGINE_*`, `CODEBERG_TOKEN`, `TURNSTILE_SECRET`) exist only as Cloudflare Pages secrets. Never commit them; `.dev.vars` is git-ignored.
- `/admin` is a public page that does nothing without the admin token; all `/api/admin/*` routes check the token in constant time.
- Uploads are identified by magic bytes, never by file name or declared type, file names and categories are sanitised against path traversal,
  and the review image endpoint sends `nosniff` and a sandboxing CSP.
- Moderation fails closed: if the screening service is unavailable, nothing is queued.
- If you ever leak a token, rotate it in the respective service and in the Pages settings, then redeploy.

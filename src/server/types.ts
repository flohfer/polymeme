// Minimal Cloudflare types (avoids a dev dependency on @cloudflare/workers-types).

export interface KV {
  get(key: string, type: 'json'): Promise<any>;
  get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>;
  put(key: string, value: string | ArrayBuffer, opts?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
  list(opts: { prefix?: string; limit?: number }): Promise<{ keys: { name: string }[] }>;
}

export interface Env {
  /** KV namespace binding holding the pending review queue. */
  SUBMISSIONS: KV;
  /** Secret for /admin. Must be at least 20 characters. */
  ADMIN_TOKEN: string;
  /** Sightengine credentials (free plan). */
  SIGHTENGINE_USER: string;
  SIGHTENGINE_SECRET: string;
  /** GitHub token (fine-grained, Contents: read and write on one repo) and "owner/repo". */
  GITHUB_TOKEN: string;
  GITHUB_REPO: string;
  /** Optional branch, defaults to the repo default branch. */
  GITHUB_BRANCH?: string;
  /** Optional Cloudflare Turnstile secret. When set, submissions need a valid token. */
  TURNSTILE_SECRET?: string;
}

export interface PagesContext {
  request: Request;
  env: Env;
}

export interface Pending {
  id: string;
  category: string;
  filename: string;
  mime: string;
  size: number;
  ts: number;
  flags: string[];
}

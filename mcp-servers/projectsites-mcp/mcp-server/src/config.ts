/**
 * @module config
 * @description Runtime configuration and the REST endpoint map for the
 * Project Sites MCP server.
 *
 * Everything is resolved **at call time** (not module load) so tests and
 * embedders can flip env vars after import — the same contract the
 * `skills-gateway-mcp` server uses.
 *
 * ## Endpoint provenance
 *
 * Core paths live in tools.ts. SDK paths are defaults for the routes named
 * in issue 5. Verify them against the selected deployment before use.
 *
 * @see https://github.com/heymegabyte/agent-skills/issues/5
 */

/** Where the API lives. Trailing slash is stripped so path joins stay clean. */
export const apiBaseUrl = (env: NodeJS.ProcessEnv = process.env): string =>
  (env.PROJECT_SITES_API_URL ?? 'https://projectsites.dev').replace(/\/+$/, '');

/** Bearer token for the Project Sites API. Empty string means "not configured". */
export const apiKey = (env: NodeJS.ProcessEnv = process.env): string => env.PROJECT_SITES_API_KEY?.trim() ?? '';

/** Per-request timeout. Kept short so a wedged socket cannot stall an agent turn. */
export const requestTimeoutMs = (env: NodeJS.ProcessEnv = process.env): number => {
  const raw = Number(env.PROJECT_SITES_TIMEOUT_MS ?? 30_000);
  return Number.isInteger(raw) && raw > 0 && raw <= 2_147_483_647 ? raw : 30_000;
};

/** Cloudflare credentials are read only by the provisioning module. */
export const cloudflare = (env: NodeJS.ProcessEnv = process.env) => ({
  apiToken: env.CF_API_TOKEN ?? '',
  accountId: env.CF_ACCOUNT_ID ?? '',
  /** Wrangler binary. Overridable so tests can point at a fixture. */
  wranglerBin: env.WRANGLER_BIN ?? 'wrangler',
});

/**
 * REST paths for the SDK passthrough group.
 *
 * `:siteId` is substituted by {@link resolvePath}. Anything not present here has
 * a core path inline in `tools.ts`.
 */
export const SDK_ENDPOINTS = {
  list_snapshots: 'GET /api/sites/:siteId/snapshots',
  list_media: 'GET /api/media/assets',
  list_form_submissions: 'GET /api/sites/:siteId/form-submissions',
  get_site_trust_profile: 'GET /api/sites/:siteId/trust-profile',
  update_site_trust_profile: 'PUT /api/sites/:siteId/trust-profile',
  list_audit_exports: 'GET /api/audit-exports',
  get_sso_config: 'GET /api/sso/config',
  update_sso_config: 'PUT /api/sso/config',
  append_sla_snapshot: 'POST /api/sla/snapshots',
} as const;

/** A tool name from {@link SDK_ENDPOINTS}. */
export type SdkToolName = keyof typeof SDK_ENDPOINTS;

/**
 * Resolve a tool's `"METHOD /path"` string, honouring the per-tool env override
 * `PROJECT_SITES_ENDPOINT_<UPPER_SNAKE_TOOL>` (e.g.
 * `PROJECT_SITES_ENDPOINT_GET_SSO_CONFIG="GET /api/v2/sso"`).
 */
export function endpointFor(tool: SdkToolName, env: NodeJS.ProcessEnv = process.env): { method: string; path: string } {
  const override = env[`PROJECT_SITES_ENDPOINT_${tool.toUpperCase()}`];
  const raw = override?.trim() || SDK_ENDPOINTS[tool];
  const [method = 'GET', ...rest] = raw.split(/\s+/);
  return { method: method.toUpperCase(), path: rest.join(' ') };
}

/** Substitute `:name` tokens; throw rather than ship a literal `:siteId` to the API. */
export function resolvePath(path: string, params: Record<string, string>): string {
  const unused = new Set(Object.keys(params));
  const resolved = path.replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, (_match, key: string) => {
    unused.delete(key);
    const value = Object.hasOwn(params, key) ? params[key] : undefined;
    if (value === undefined) throw new Error(`Missing path parameter ":${key}" for ${path}`);
    return encodeURIComponent(value);
  });
  if (unused.size) throw new Error('Missing path placeholder for ' + [...unused].join(', '));
  return resolved;
}

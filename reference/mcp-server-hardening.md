# MCP Server Hardening — Implementation Reference

Sourced on demand by `rules/mcp-server-hardening.md`.

---

## 1. Per-tool rate limiting — DO sliding-window implementation

`McpRateLimiter` Durable Object + `checkRateLimit` dispatch helper. The DO tracks
per-user/per-tool request timestamps in memory; the helper reads `TOOL_RATE_LIMITS`
config and throws `McpError` on 429. Add the `MCP_RATE_LIMITER` DO binding to
`wrangler.toml`.

```ts
// src/rate-limiter.ts
export class McpRateLimiter implements DurableObject {
  private requests: number[] = [];

  async fetch(req: Request): Promise<Response> {
    const body = await req.json<{ toolName: string; windowMs: number; limit: number }>();
    const now = Date.now();
    this.requests = this.requests.filter(t => t > now - body.windowMs);
    if (this.requests.length >= body.limit) {
      return Response.json({ allowed: false, retryAfter: Math.ceil((this.requests[0] + body.windowMs - now) / 1000) }, { status: 429 });
    }
    this.requests.push(now);
    return Response.json({ allowed: true });
  }
}
```

```ts
// src/index.ts — tool dispatch helper
async function checkRateLimit(env: Env, toolName: string, userId: string): Promise<void> {
  const key = `${userId}:${toolName}`;
  const id = env.MCP_RATE_LIMITER.idFromName(key);
  const stub = env.MCP_RATE_LIMITER.get(id);
  const cfg = TOOL_RATE_LIMITS[toolName] ?? { windowMs: 60_000, limit: 60 };
  const res = await stub.fetch('https://do/', { method: 'POST', body: JSON.stringify({ toolName, ...cfg }) });
  const { allowed, retryAfter } = await res.json<{ allowed: boolean; retryAfter?: number }>();
  if (!allowed) throw new McpError(ErrorCode.InvalidRequest, `Rate limit exceeded for ${toolName}. Retry in ${retryAfter}s.`);
}
```

`wrangler.toml` binding:

```toml
[[durable_objects.bindings]]
name = "MCP_RATE_LIMITER"
class_name = "McpRateLimiter"
```

---

## 2. Audit logging — `mcp_tool_calls` D1 schema + `logToolCall` helper

The generator supplies `src/audit-log.ts`, `src/scrub-pii.ts` and `migrations/0001_mcp_tool_calls.sql` with `--harden`. Apply that migration to the intended D1 database and verify the table, status constraint and indexes before binding `AUDIT_DB`. Existing tables may need a reviewed migration.

```ts
import { logToolCall, withAuditLog } from './audit-log.js'

// Bind a trusted actor per request. Apply authentication and validation first.
const invoke = withAuditLog(handler, env, registeredServer, opaqueActorId)
const result = await invoke(registeredTool, validatedArgs)
```

- The wrapper preserves the returned result or thrown value. It records a resolved MCP failure with `isError: true` as an error. It never serializes response content.
- Pass empty arguments to `logToolCall` for denials before dispatch. Map status to `auth_denied` or `rate_limited` and never store raw exception details.
- The helper hashes screened JSON, including truncation markers. Keys and order affect the digest. Do not use it as a unique request ID, authorization decision or proof that sensitive data is anonymous.
- The wrapper stops waiting after 2500 ms. Storage may still finish. A returned tool result does not prove delivery. Reconcile required audit records independently and do not replay tools.
- Exercise the [D1 binding](https://developers.cloudflare.com/d1/worker-api/prepared-statements/) with synthetic calls. Verify stored status, identity and absence of raw arguments or results. Separately test a failed and stalled sink.
- Apply [the audit retention policy](pii-handling-discipline.md) to identifiers, backups and exports.

---

## 3. Destructive tool gate — `src/config.ts` + `assertDestructiveAllowed`

`ALLOW_DESTRUCTIVE` env var enables all destructive tools; `DESTRUCTIVE_ALLOWLIST` is a
comma-separated list for per-tool allowlisting. Gate fires in dispatch before rate
limiting and before the handler.

```ts
// src/config.ts
export const ALLOW_DESTRUCTIVE = env.ALLOW_DESTRUCTIVE === 'true'
  || (globalThis as any).__MCP_ALLOW_DESTRUCTIVE === true;  // set by parent process for stdio

export const DESTRUCTIVE_ALLOWLIST: Set<string> = new Set(
  (env.DESTRUCTIVE_ALLOWLIST ?? '').split(',').map(s => s.trim()).filter(Boolean)
);
```

```ts
function assertDestructiveAllowed(toolName: string): void {
  const isDestructive = /^(delete|cancel|void|refund|remove|purge|wipe|drop)_/.test(toolName);
  if (!isDestructive) return;

  if (!ALLOW_DESTRUCTIVE && !DESTRUCTIVE_ALLOWLIST.has(toolName)) {
    throw new McpError(
      ErrorCode.InvalidRequest,
      `Tool "${toolName}" is destructive and not in the allowlist. ` +
      `Set ALLOW_DESTRUCTIVE=true or add to DESTRUCTIVE_ALLOWLIST env var to enable.`
    );
  }
}
```

Provision secrets:

```bash
# Enable all destructive tools (use with care):
wrangler secret put ALLOW_DESTRUCTIVE    # enter: true

# Or allowlist specific tools only (preferred):
wrangler secret put DESTRUCTIVE_ALLOWLIST  # enter: delete_item,cancel_subscription
```

For stdio servers, the parent process sets `process.env.ALLOW_DESTRUCTIVE` or
`__MCP_ALLOW_DESTRUCTIVE` on the child.

---

## 4. Auth — `verifyRequest` for HTTP transport

For an internal human-only MCP Worker, call this guard before dispatch. Replace the
team issuer and audience with trusted application configuration. Return HTTP 401 on
verification failure. Authorize the verified actor for each tool and resource separately.

```ts
import { jwtVerify, createRemoteJWKSet } from 'jose';

const issuer = 'https://your-team.cloudflareaccess.com';
const keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer));

export async function verifyRequest(req: Request): Promise<string> {
  const token = req.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) throw new Error('Missing Access assertion');
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ['RS256'],
    issuer,
    audience: 'mcp-aud',
    requiredClaims: ['exp', 'sub', 'email'],
  });
  if (typeof payload.sub !== 'string' || !payload.sub.trim() ||
      typeof payload.email !== 'string' || !payload.email.trim()) {
    throw new Error('Missing human identity');
  }
  return payload.sub;
}
```

Use a separate service audience for workloads. Keep OAuth resource validation in place
for protected MCP transports. See `[[mcp-auth-options]]` for credential selection.

---

## 5. Resource limits — dispatch enforcement code

Enforce in dispatch before Zod parse. Fail fast — never let oversized payloads reach
the handler. Limits are configurable via env vars (defaults in the rule's table).

```ts
// In dispatch before Zod parse:
const argsStr = JSON.stringify(toolArgs);
const maxArgs = parseInt(env.MCP_MAX_ARGS_BYTES ?? '65536');
if (argsStr.length > maxArgs) {
  throw new McpError(ErrorCode.InvalidParams, `Args payload ${argsStr.length}B exceeds limit ${maxArgs}B`);
}

// Wrap handler with timeout:
const maxMs = parseInt(env.MCP_TOOL_TIMEOUT_MS ?? '30000');
const result = await Promise.race([
  handler(parsed.data),
  new Promise<never>((_, rej) => setTimeout(() => rej(new McpError(ErrorCode.InternalError, 'Tool timeout')), maxMs))
]);

// Check response size before returning:
const resStr = JSON.stringify(result);
const maxRes = parseInt(env.MCP_MAX_RESPONSE_BYTES ?? '1048576');
if (resStr.length > maxRes) {
  throw new McpError(ErrorCode.InternalError, `Response ${resStr.length}B exceeds limit ${maxRes}B — tool must paginate`);
}
```

---

## 6. Zod `.strict()` enforcement pattern

Full dispatch pattern showing validation error logging before throwing.

```ts
// WRONG — accepts arbitrary extra fields
const schema = z.object({ id: z.string() });

// CORRECT — rejects unknown fields
const schema = z.object({ id: z.string() }).strict();

// Enforcement in dispatch:
const parsed = schema.safeParse(toolArgs);
if (!parsed.success) {
  await logToolCall(env, { toolName, scrubbedArgs: {}, status: 'error',
    latencyMs: 0, userId, serverName: registeredServer, errorCode: 'InvalidParams' });
  throw new McpError(ErrorCode.InvalidParams, 'Invalid tool arguments');
}
```

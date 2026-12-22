# MCP Server Hardening — Implementation Reference

Sourced on demand by `rules/mcp-server-hardening.md`.

---

## 1. Durable admission on Workers

The scaffold's in-memory example loses counters on eviction. For strict sliding windows use a SQLite-backed Durable Object per scoped key.
Bind `MCP_RATE_LIMITER` to the exported class with a reviewed SQLite migration. Keep this interface private to trusted dispatch.

- Authenticate and authorize first. Derive a collision-safe key from tenant, actor and registered tool using a serialized tuple of validated opaque IDs.
- Select a bounded window and limit from trusted server configuration. Do not accept quota settings from tool arguments.
- Run pruning, count and conditional insertion together in one synchronous storage transaction using `ctx.storage.transactionSync`.
- Read the count inside the transaction. Insert one row only when below the limit. Keep duplicate timestamps as distinct events.
- Capture the current epoch milliseconds once per decision. Bind the cutoff as current time minus the window. Execute the schema initialization once per object startup.

```sql
CREATE TABLE IF NOT EXISTS admissions (at_ms INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS admissions_time ON admissions(at_ms);
```

```sql
DELETE FROM admissions WHERE at_ms <= ?;
SELECT COUNT(*) AS used, MIN(at_ms) AS oldest FROM admissions;
```

Only on admission, within the same transaction:

```sql
INSERT INTO admissions(at_ms) VALUES (?);
```

- Return the decision after the transaction succeeds. For denial, calculate retry delay from the oldest retained admission and window.
- On storage failure deny dispatch. Keep separate limits for concurrency and total spend. Plan expiry cleanup for inactive objects.
- Test same-time and simultaneous arrivals, exact expiry, independent scopes and a restart backed by the same storage. Verify a storage failure never invokes the handler.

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

## 3. Destructive tool permissions

Hardened forge output checks permission before validating arguments or issuing requests. Denials return `DESTRUCTIVE_BLOCKED` in a tool error.

- Identify DELETE methods even when their operation identifiers are opaque. Check action tokens in camelCase, snake_case and punctuated names.
- Review the resulting list for operations with provider-specific side effects. Explicitly register additional destructive operations in a hand-written server.
- Use only the exact string `true` to enable all classified operations. Prefer a comma-separated list of exact tool identifiers.

```ts
interface PermissionBindings {
  ALLOW_DESTRUCTIVE?: string;
  DESTRUCTIVE_ALLOWLIST?: string;
}

function permitsDestructiveTool(toolName: string, bindings: PermissionBindings): boolean {
  return bindings.ALLOW_DESTRUCTIVE === 'true'
    || (bindings.DESTRUCTIVE_ALLOWLIST ?? '').split(',').some(id => id.trim() === toolName);
}
```

Check this only for known, nonempty registered names. For stdio, pass the child environment. For Workers, use the current request's bindings.

```bash
wrangler secret put DESTRUCTIVE_ALLOWLIST
```

For example, entering `delete_item,cancel_subscription` permits those two identifiers. Setting `ALLOW_DESTRUCTIVE=false` leaves the list in effect.

### Worker access

- The generated HTTP endpoint requires `MCP_SECRET` and `API_KEY`. It rejects cross-origin browser requests and accepts authenticated clients without an Origin header.
- The shared bearer secret authenticates a client. It supplies no individual actor identity or resource grants. Add actor authorization before exposing sensitive operations.
- Enable audit and rate limiting only after connecting their handlers and provisioning the corresponding bindings.
- Test with `npm run check:mcp-builds` in the catalog. The isolated fixture uses the locked SDK, synthetic bindings and local responses.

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

## 5. Resource limits

- Enforce transport byte limits while receiving the body, including streamed or decompressed input. Bound parsing depth and aggregate request size.
- Validate configuration as bounded positive integers. Apply the rule's limits to serialized UTF-8 bytes. Reject unsupported values safely.
- For bounded JSON payloads use `new TextEncoder().encode(JSON.stringify(value)).byteLength`. Test non-ASCII content at and above the cap.
- Paginate or limit output before building large objects. Validate the final envelope and encoded size before delivery.
- Bound concurrent calls with recoverable leases. Pass cancellation signals to supported operations and release capacity after the work stops.
- A timeout only establishes that the caller stopped waiting. Reconcile unknown outcomes before retrying effects.

## 6. Zod `.strict()` enforcement pattern

Full dispatch pattern showing validation error logging before throwing.

```ts
// Reject unknown fields at the boundary
const schema = z.object({ id: z.string() }).strict();

// Enforcement in dispatch:
const parsed = schema.safeParse(toolArgs);
if (!parsed.success) {
  await logToolCall(env, { toolName, scrubbedArgs: {}, status: 'error',
    latencyMs: 0, userId, serverName: registeredServer, errorCode: 'InvalidParams' });
  throw new McpError(ErrorCode.InvalidParams, 'Invalid tool arguments');
}
```

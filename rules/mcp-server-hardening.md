---
name: "mcp-server-hardening"
priority: 2
pack: "ai"
triggers:
  - "mcp server"
  - "forge-from-openapi"
  - "mcp hardening"
  - "tool invocation"
  - "mcp production"
  - "mcp audit"
  - "mcp rate limit"
  - "destructive tool"
  - "mcp auth"
  - "mcp security"
paths:
  - "mcp-servers/**"
  - "**/src/index.ts"
  - "**/wrangler.toml"
  - "forge-templates/**"
last_reviewed: 2026-06-29
superseded_by: null
---

# MCP Server Hardening

Every forge-generated MCP server is production-hostile by default — it trusts callers, logs nothing, and exposes every tool equally. This rule closes that gap before the server is registered in `~/.claude.json` or deployed to CF Workers. Apply ALL sections below to every server before `/deploy-forged-mcp` runs.

## When this fires

- Any `/forge-from-openapi --target=mcp-server` run
- Any `mcp-servers/**` file is created or modified
- Any new MCP server is being registered in `~/.claude.json` or `settings.json`
- Pre-flight checklist before `/audit-mcp-fleet`

---

## 1. Per-tool rate limiting (DO-based sliding window)

Every MCP server MUST attach a Durable Object rate limiter at the tool-dispatch layer.

- Use `McpRateLimiter` DO with an in-memory sliding-window keyed `userId:toolName`.
- Call `checkRateLimit(env, toolName, userId)` before the tool handler runs; throws `McpError` on 429.
- Add `MCP_RATE_LIMITER` DO binding to `wrangler.toml`.

**Default limits per tool class** (override in `TOOL_RATE_LIMITS` map):

| Class | window | limit |
|---|---|---|
| read (`list_*`, `get_*`, `search_*`) | 60s | 120 |
| write (`create_*`, `update_*`) | 60s | 30 |
| destructive (`delete_*`, `cancel_*`, `void_*`, `refund_*`) | 300s | 5 |
| default (unclassified) | 60s | 60 |

See `reference/mcp-server-hardening.md` for the `McpRateLimiter` DO class and `checkRateLimit` helper.

---

## 2. Audit logging — `mcp_tool_calls` D1 table

- Require an audit path for every dispatch outcome. Generating helpers alone provides no evidence of active logging.
- Bind `AUDIT_DB`, apply the migration and wrap the validated handler once. Explicitly account for denied and rate-limited calls that never enter the handler.
- Use a registered tool name, server name and opaque actor ID. Restrict access to these identifiers and argument digests. Set a documented retention schedule per deployment.
- The generated helper attempts a best-effort write. For mandatory evidence, require durable admission before dispatch and reconcile outcomes independently. Never repeat a side effect because logging failed.
- Follow the [integration reference](../reference/mcp-server-hardening.md) and verify stored rows with synthetic calls.

## 3. Secret handling

- The MCP scaffold uses the structured scrubber in its own `src/scrub-pii.ts`. The separate application template has a string-only redactor.
- Validate and minimize input before dispatch. Record only a digest of screened arguments. Exclude raw inputs, results, headers and provider errors from diagnostics.
- Pattern matching cannot identify every secret. Use an explicit field allowlist and exclude free text and credentials from any separate telemetry.

---

## 4. Per-tool permission scoping — destructive allowlist

Classify every DELETE and recognize destructive actions across mixed case and punctuation. Review custom operation names for hidden side effects.

- Hardened forge output blocks classified operations before validation. Only the exact string `true` in `ALLOW_DESTRUCTIVE` enables all of them.
- Prefer `DESTRUCTIVE_ALLOWLIST` with exact, comma-separated tool names. A wildcard grants no access to other tools.
- Use request bindings on Workers and child environment variables for stdio. Never copy Worker credentials into process state.
- Verify older deployments separately. Regenerating a scaffold does not change existing installations.

See `reference/mcp-server-hardening.md` for per-tool permission checks and actor authorization.

---

## 5. Server-side validation — strict Zod, no passthrough

Every tool's input schema MUST use `.strict()` — unknown fields cause an immediate parse error. No `passthrough()`, no `catchall()`, no bare `z.object({})` without `.strict()`.

- Record validation failures with a fixed code and empty arguments. Keep schema details and submitted values private.

See `reference/mcp-server-hardening.md` for the dispatch enforcement pattern.

---

## 6. Tool documentation requirements

Every generated tool MUST have:

- **1-line description** — present in `server.tool('name', 'description here', schema, handler)`.
- **`@dangerous` JSDoc tag** — required on every destructive tool's handler function.

CI gate — run post-forge, fails build if counts don't match:

```bash
DESTRUCTIVE=$(grep -cE "server\.tool\s*\(\s*'(delete|cancel|void|refund|remove|purge|wipe|drop)_" src/index.ts)
TAGGED=$(grep -c '@dangerous' src/index.ts)
[ "$DESTRUCTIVE" -le "$TAGGED" ] || { echo "Missing @dangerous tags"; exit 1; }
```

---

## 7. Auth — transport-aware enforcement

### stdio transport

- Trusts the parent process. No bearer token check.
- `userId` for audit logs = `stdio:parent` (no real identity).
- If the stdio server will be exposed via a proxy or relay (e.g., MCP Bridge), treat it as HTTP and apply JWT verification.

### HTTP transport (Cloudflare Workers)

Authenticate every protected HTTP request before MCP dispatch. Enforce tool permissions separately.

- Validate the current resource, actor and scopes on every request. Session identifiers cannot prove identity.
- For Access applications validate the signed assertion at the Worker. Reject missing identity and never fall back to a shared secret on that endpoint.
- Separate service and user audiences. Apply the edge policy to all relevant routes and check alternate entry points per `[[cf-zero-trust-access]]`.

See `reference/mcp-server-hardening.md` for the human Access guard and `[[mcp-auth-options]]` for resource OAuth.

---

## 8. Resource limits

Hard limits applied in the tool dispatch wrapper. Fail fast — never let an oversized payload reach the handler.

| Limit | Default | Override env var |
|---|---|---|
| Max args size (JSON bytes) | 64 KB | `MCP_MAX_ARGS_BYTES` |
| Max response size (JSON bytes) | 1 MB | `MCP_MAX_RESPONSE_BYTES` |
| Default tool timeout | 30s | `MCP_TOOL_TIMEOUT_MS` |
| Max concurrent tool calls per user | 4 | `MCP_MAX_CONCURRENT` |

See `reference/mcp-server-hardening.md` for the dispatch enforcement code.

---

## Hardening checklist (run before `/deploy-forged-mcp`)

- [ ] DO rate limiter wired + `wrangler.toml` binding added
- [ ] `mcp_tool_calls` D1 table migration created + applied
- [ ] Audit integration verified with synthetic success, tool error, rejection and unavailable storage
- [ ] Destructive allowlist gate in tool dispatch
- [ ] All tool schemas use `.strict()`
- [ ] All tools have 1-line description
- [ ] All destructive tools have `@dangerous` JSDoc tag + bash gate in CI
- [ ] HTTP servers: expected issuer, audience and identity enforced, no fallback on failure
- [ ] stdio servers: `userId = 'stdio:parent'` in log entries
- [ ] Resource limits (args, response, timeout) set in dispatch

---

## See

- `[[cf-do-rate-limiter]]` — Durable Object sliding-window pattern with hibernation
- `[[cf-zero-trust-access]]` — CF Access JWT verification + application policy
- `[[pii-handling-discipline]]` — SHA-256 hashing before storage, never raw values in audit rows
- `[[audit-mcp-fleet]]` — post-deploy healthcheck + drift detection for registered servers
- `[[supply-chain-integrity]]` — SHA-pin all action versions; `npm ci` in CI; Socket.dev behavioral scan
- `rules/ai-agent-security.md` — MCP tool poisoning, rug pulls, OAuth confused deputy
- `rules/auth-permissions-security-supervisor.md` — server-side enforcement layer
- `rules/tool-design-as-api.md` — narrow, typed, safe-by-default tools as the least-agency posture

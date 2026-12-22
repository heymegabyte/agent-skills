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

Check the deployed transport and actual dispatch path before registering a server. A generated helper alone proves no runtime protection.

## When this fires

Review new or changed servers, tool registrations and releases. Inspect the [integration reference](../reference/mcp-server-hardening.md).

## 1. Per-tool rate limiting

- Apply trusted actor, tenant and registered tool budgets before invoking a handler. Add separate pre-authentication traffic controls.
- On Workers, use a serialized durable counter or window for strict limits. A memory-only counter resets on eviction.
- For local transports, enforce equivalent limits in the trusted host. Fail closed for costly mutations when admission state is unavailable.
- Starting local budgets are 120 reads or 30 writes per minute and five destructive calls per five minutes. Deny unclassified tools pending review.
- Verify concurrent calls, isolation, expiry and restart behavior. Avoid treating an HTTP transport status as an MCP tool result.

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

Use `z.strictObject` or an equivalent strict schema at every object boundary — unknown fields cause an immediate parse error. No `passthrough()`, no `catchall()`, no bare `z.object({})` without `.strict()`.

- Record validation failures with a fixed code and empty arguments. Keep schema details and submitted values private.

See `reference/mcp-server-hardening.md` for the dispatch enforcement pattern.

---

## 6. Tool documentation requirements

- Register a concise description, input schema, result contract and side effects for every tool.
- Document destructive handlers with `@dangerous` where supported. Compare registered names against an independent action inventory.
- Test classification through dispatch. Counts of tags, annotations and name prefixes cannot establish enforcement.

## 7. Auth — transport-aware enforcement

### stdio transport

- Verify the launcher, executable, working directory and child environment. Keep stdout reserved for protocol messages.
- An audit label such as `stdio:parent` identifies a transport. Require separate identity evidence wherever grants depend on the actor.
- If the stdio server will be exposed via a proxy or relay (e.g., MCP Bridge), treat it as HTTP and apply JWT verification.

### HTTP transport (Cloudflare Workers)

Authenticate every protected HTTP request before MCP dispatch. Enforce tool permissions separately.

- Validate the current resource, actor and scopes on every request. Session identifiers cannot prove identity.
- For Access applications validate the signed assertion at the Worker. Reject missing identity and never fall back to a shared secret on that endpoint.
- Separate service and user audiences. Apply the edge policy to all relevant routes and check alternate entry points per `[[cf-zero-trust-access]]`.

See `reference/mcp-server-hardening.md` for the human Access guard and `[[mcp-auth-options]]` for resource OAuth.

---

## 8. Resource limits

Enforce these local ceilings in the transport and dispatch wrapper. Verify that each deployment implements the configured values. Fail fast — never let an oversized payload reach the handler.

| Limit | Default | Override env var |
|---|---|---|
| Max args size (JSON bytes) | 64 KiB | `MCP_MAX_ARGS_BYTES` |
| Max response size (JSON bytes) | 1 MiB | `MCP_MAX_RESPONSE_BYTES` |
| Default tool timeout | 30s | `MCP_TOOL_TIMEOUT_MS` |
| Max concurrent tool calls per user | 4 | `MCP_MAX_CONCURRENT` |

See `reference/mcp-server-hardening.md` for the dispatch enforcement code.

---

## Hardening checklist (run before `/deploy-forged-mcp`)

- Verify real bindings, migrations and admission state after eviction.
- Exercise successful, malformed, denied, timed-out and rate-limited requests with isolated fixtures.
- Verify HTTP origin, identity, audience and resource authorization. Verify stdio launcher isolation separately.
- Check destructive permissions, output validation, cancellation, state reconciliation and audit sink failures.

## See

- `[[cf-do-rate-limiter]]` — Durable Object sliding-window pattern with hibernation
- `[[cf-zero-trust-access]]` — CF Access JWT verification + application policy
- `[[pii-handling-discipline]]` — SHA-256 hashing before storage, never raw values in audit rows
- `[[audit-mcp-fleet]]` — post-deploy healthcheck + drift detection for registered servers
- `[[supply-chain-integrity]]` — SHA-pin all action versions; `npm ci` in CI; Socket.dev behavioral scan
- `rules/ai-agent-security.md` — MCP tool poisoning, rug pulls, OAuth confused deputy
- `rules/auth-permissions-security-supervisor.md` — server-side enforcement layer
- `rules/tool-design-as-api.md` — narrow, typed, safe-by-default tools as the least-agency posture

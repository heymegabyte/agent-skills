---
last_reviewed: 2026-12-21
superseded_by: null
name: "mcp-auth-options"
priority: 2
pack: "core"
triggers:
  - "mcp auth"
  - "mcp server auth"
  - "mcp transport"
  - "cloudflare access mcp"
  - "oauth mcp"
  - "bearer mcp"
  - "stdio mcp"
paths:
  - "mcp-servers/**"
  - "src/mcp/**"
  - "worker/mcp/**"
  - "*.mcp.ts"
---

# MCP Auth Options

Pick auth at MCP design time — retrofitting is painful. Decision is driven by transport, caller identity, and blast radius.

For estate-wide routing and profiles, load `mcp-estate-control-plane`. Distinguish portal authentication, upstream user delegation, direct Worker authentication, and LiteLLM virtual-key authorization. They are not interchangeable.

Follow [MCP authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization) for protected HTTP servers. Publish RFC 9728 metadata with the resource identifier and associated authorization servers. Check each authorization server's issuer against its expected URL. Validate tokens for this resource and enforce scopes per tool.

## Transport determines the auth floor

- Local stdio inherits the launcher’s permissions. Scope file access and pass only required credentials.
- For protected Streamable HTTP, validate Origin when present, authenticate each request and enforce authorization independently of session IDs. Bind local listeners to loopback.
- Public anonymous access requires an intentionally public, read-only service isolated from private tools and data. Enforce usage limits.

## Option 1 — Local stdio

- Pin a trusted executable and use an absolute path. Review the package and launch arguments before running it.
- Inject downstream credentials through a scoped launcher or secret manager. Keep tokens out of shared config, process arguments and logs.
- Keep protocol messages on stdout and send sanitized diagnostics to stderr.
- A network bridge changes the trust boundary. Apply HTTP authentication and authorization before exposing a local tool.

## Option 2 — HTTP + Cloudflare Access JWT

Use when: the MCP is deployed as a Worker, called by Claude Code CLI or internal agents, and the caller is always a Megabyte Labs / emdash org member.

- Deploy the Worker behind a Cloudflare Access application (zero-trust policy)
- Assign a distinct Access audience to the MCP application. Gate human access by the approved group.
- For agents, use a separate Service Auth application and validate its service identity as described in `[[cf-zero-trust-access]]`.
- For a dedicated human-only MCP Worker, replace the team slug and audience below and register the MCP transport after the guards.

```ts
import { Hono } from 'hono';
import { cloudflareAccess } from '@hono/cloudflare-access';

const app = new Hono();
app.use('*', async (c, next) => {
  if (!c.req.header('Cf-Access-Jwt-Assertion')?.trim()) return c.body(null, 401);
  await next();
});
app.use('*', cloudflareAccess('your-team', 'mcp-aud'));
app.use('*', async (c, next) => {
  const { sub, email } = c.get('accessPayload');
  if (typeof sub !== 'string' || !sub.trim() ||
      typeof email !== 'string' || !email.trim()) return c.body(null, 403);
  await next();
});

export default app;
```

Validate the Access assertion at the origin even when alternate entry points are disabled. Check tool-level permissions before dispatch. Keep transport OAuth requirements separate from the edge policy.

When this server is linked through a Cloudflare MCP Portal, portal OAuth authenticates humans. WARP may be required as device posture but does not replace browser OAuth. A service-token workload must be authorized at both the portal and upstream Access application; an admin-credential mapping uses `on_behalf=false` and must be explicitly approved.

Cross-link: `[[cf-zero-trust-access]]`

## Option 3 — HTTP + OAuth via Auth0 Token Vault

Use this pattern for delegated operations against a customer's connected provider account.

1. Validate the incoming Auth0 access token for this MCP resource. Check issuer, audience, validity period, scopes and tenant membership. Reject invalid tokens before calling the vault.
2. Derive the actor from the verified issuer and subject. Ignore `x-user-id` for identity. Verify account ownership server-side and restrict the connection to the requested tool.
3. Configure the [Token Vault access token exchange](https://auth0.com/docs/secure/tokens/token-vault/access-token-exchange-with-token-vault) for the API's confidential client. Send the validated Auth0 access token as `subject_token` to the tenant token endpoint with the permitted connection.
4. Use the returned provider token only for the intended API and granted operation. Keep it out of tool responses and logs. On missing consent, request account connection and stop the operation.
5. Test cross-tenant account selection, revoked consent and insufficient scope. Verify no provider operation runs on failure.

Cross-link to `[[auth0-token-vault]]` for configuration.

## Option 4 — Machine identities

- Prefer a separate Access Service Auth application or short-lived, resource-bound OAuth credentials supported by the deployment.
- For a private legacy HTTP integration with a fixed caller, isolate any static bearer credential from the user OAuth endpoint. Issue independent, revocable, high-entropy credentials per workload.
- Use TLS and a maintained bearer validator. Accept one Authorization header with a valid Bearer scheme. Reject malformed, duplicate, revoked and missing credentials.
- Store secrets in the platform secret manager. Map each verified caller to explicit tools and resources. Rotate with a bounded overlap and test rejection of retired credentials.
- Return a bearer challenge with 401 for failed authentication and 403 for insufficient permissions. Avoid logging credential values.

## Decision table

| Who owns the MCP | Who calls it         | What it does            | Auth option            |
|------------------|----------------------|-------------------------|------------------------|
| You (local)      | Claude Code CLI      | Read/write local        | Local stdio        |
| You (deployed)   | You (Claude Code)    | Read internal data      | CF Access JWT          |
| You (deployed)   | Org members          | Read/write internal     | CF Access JWT          |
| You (deployed)   | Customer agents      | Act as customer         | OAuth / Token Vault    |
| You (deployed)   | Another Worker/agent | Read/write (no user)    | Machine identity     |
| You (deployed)   | Public internet      | Public read             | Isolated public reads   |

## Destructive operations — extra gate regardless of auth

For deletes, deployments, payments and outbound messages, enforce these application controls.

1. Authorize the actor and target. Offer an explicit side-effect-free preview with the exact affected resources.
2. Require approval through a trusted interface. Bind it to the actor, tenant, action and parameters with a short lifetime and single-use enforcement.
3. Record a sanitized audit event and idempotency key before execution. Reject replay and record the result. Test that a changed target invalidates approval.

Per `[[mcp-server-hardening]]` and `[[blast-radius-minimization]]`.

## Common mistakes

- Treating a shared machine credential as proof of user identity
- Deploying stdio MCPs behind a tunnel — destroys the stdio trust model
- CF Access on a public-facing MCP that customers call — wrong tool; use OAuth
- Storing raw credentials in Wrangler configuration or client-visible flags
- Assuming an internal network alone authenticates callers
- Treating WARP as the MCP credential — it is posture/private routing, while portal OAuth or service-token headers authenticate the caller
- Assuming a portal tool allowlist protects a directly reachable upstream — enforce authorization at the upstream too
- Sharing one LiteLLM key behind a portal — this collapses caller identity and revocation; map identities or keep the planes separate

## See also

- `[[cf-zero-trust-access]]` — CF Access policy config and service token setup
- `[[auth0-token-vault]]` — per-user OAuth token storage and exchange
- `[[mcp-server-hardening]]` — rate limiting, input validation, audit logging
- `ai-agent-security` — agent trust boundaries and tool blast-radius rules
- `tool-design-as-api` — MCP tools are APIs; narrow, typed, Zod in+out

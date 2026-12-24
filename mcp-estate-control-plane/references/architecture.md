# Architecture and verification

## Portal surfaces

- `https://mcp.megabyte.space/mcp`: approved humans doing development, research, observability, and bounded media work; browser OAuth plus device posture.
- `https://automation.mcp.megabyte.space/mcp`: scheduled jobs, webhooks, CI, and unattended agents; a unique Cloudflare Access service token per workload, supplied at runtime as `CF-Access-Client-Id` and `CF-Access-Client-Secret`.
- `https://sandbox.mcp.megabyte.space/mcp` is reserved for approved human testing with browser OAuth and device posture. Deployment is unverified.
- `https://ops.mcp.megabyte.space/mcp` supports narrow human incident diagnosis and privileged operations. Retain upstream step-up for destructive actions.
- `https://canary.mcp.megabyte.space/mcp`: portal, upstream, and authorization canaries before promotion.

The primary, operations, automation and canary portals use `default_on`. Check the effective client URL for a Code Mode override. Profiles remain deny-by-default. Server and tool allowlists control discovery. Upstreams still enforce authorization.

Canonical install assignments are generated from `registry/client-profiles.json` into `generated/profiles/` in `heymegabyte/mcp.megabyte.space`. Select through `generated/profiles/index.json` using the exact host role and supported client kind. Pin consumption to the manifest's recorded source digest or canonical revision and reject a missing, stale, mismatched, or unknown selector. `install.doctor` consumes and merges the pinned manifest; it must not maintain a copied endpoint table or infer a broader profile. A client reconciler owns only remote entries whose names begin with `megabyte-`; it preserves unrelated registrations and the profile's `preserveLocalServers` entries. Never use the human primary endpoint as an automation fallback or reuse one host's service-token references on another host.

Use `macos-human` and `ubuntu-human` for interactive OAuth. Use distinct Infisical projects and Access service tokens for `macos-automation` and `ubuntu-automation`. Select `canary-human`, `sandbox-human` and `ops-human` only when explicitly requested.

## Canary and inventory constraints

Brandfetch is a paid-read, per-human OAuth/DCR canary upstream. Its server is default-disabled and its only enabled tools are `brand_search`, `get_brand_data`, `get_brand_context`, and `build_logo_urls`. Keep `get_brand`, `get_brands`, `enrich_transaction`, and `send_feedback` disabled. A synchronized catalog change grants nothing: review the new tool, update the canonical allowlist, and repeat discovery, forced-denial, quota, revocation, isolation, and rollback verification before any grant or promotion.

GitHub public inventory is discovery evidence only. A public endpoint, public repository, tool catalog, or successful unauthenticated metadata request does not create a portal attachment or profile/tool entitlement. Its effective grant is zero until the canonical registry names the server, endpoint, authentication and delegation mode, profiles, exact tools, direct-endpoint protection, and live positive and negative authorization evidence. Do not translate a public inventory entry into a generated client grant.

## Cloudflare-native availability baseline

Baseline portal operation may depend only on Cloudflare Portal, Access, DNS, Gateway, Workers, and independently hosted remote SaaS MCPs with recorded failure-domain evidence. It must not depend on home Internet, Coolify, Proxmox, private LAN routes, tunnels to those origins, local stdio, CUA Driver, BrowserMCP, filesystem, shell, Docker, or an interactive workstation session. Those tools remain local or in explicitly labeled extended profiles. An outage of an extended origin must not prevent baseline authentication, protocol readiness, `tools/list`, an allowed baseline call, or an unauthorized-call denial.

## Cloudflare limitations that change decisions

- Portals accept remote Streamable HTTP/SSE upstreams, not stdio.
- Human portal clients require browser authentication; WARP identity does not replace that flow.
- Independent MFA, purpose justification, and temporary approval are not enforced for servers authorized through a portal. Keep sensitive step-up at the upstream or use separately audited direct access.
- Admin OAuth can expire without notification. Monitor Error and Sync required states.
- Upstream calls time out after 60 seconds.
- Gateway routing supports Streamable HTTP, not SSE.
- Service tokens are checked at both portal and upstream Access applications.

## LiteLLM boundary

LiteLLM owns model/provider routing, virtual keys, teams, budgets, and application execution. It is not the default public MCP front door. Production keys require explicit server/tool access; model-only keys use `no-mcp-servers`. Never share a fleet-wide LiteLLM key.

## Protocol readiness

- For [MCP 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle), verify version, identity and capabilities in per-request metadata. Do not require a legacy handshake.
- For [legacy MCP](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle), verify the `initialize` exchange and `notifications/initialized` before tool discovery.
- Test each supported lifecycle separately. Record the actual protocol and transport for each consumer.

## Required evidence

- Registry/schema validation and generated-output drift check.
- Client matrix for every configured harness.
- Positive and negative authorization at both `tools/list` and `tools/call`.
- Expired/revoked OAuth, stale capability sync, rate limit, DLP block, upstream outage, timeout/job polling, and rollback tests.
- One correlation ID across Access, Portal, upstream, LiteLLM when applicable, and observability systems without raw secrets or sensitive payloads.
- Per-consumer cutover receipts naming the host/client manifest digest, replacement endpoint, protocol version, readiness, discovery, allowed call, expected denial, and tested rollback. Retire a predecessor only after every in-scope live consumer has such a receipt; source configuration, inventory, generation, and canary success alone are insufficient.

Primary documentation:

- Cloudflare MCP Portals: https://developers.cloudflare.com/agents/model-context-protocol/cloudflare/mcp-portal/
- LiteLLM MCP: https://docs.litellm.ai/docs/mcp/
- LiteLLM MCP access: https://docs.litellm.ai/docs/proxy/access_management/mcp

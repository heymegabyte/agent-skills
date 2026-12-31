---
pack: "infra"
name: "cloudflare-code-mode-mcp"
priority: 3
triggers: ["Cloudflare Code Mode", "Cloudflare API MCP", "Cloudflare API via MCP"]
---

# Cloudflare Code Mode MCP — the agent's primary lever on our primary provider

Cloudflare is our primary provider. The agent must always know it can drive the ENTIRE Cloudflare account through one server — the Code Mode MCP — and default to CF-native capabilities. Cross-links: `[[cloudflare-lock-in-is-leverage]]` · `[[cloudflare-agent-fabric]]` · `[[cloudflare-native-provisioning]]` · `[[mcp-estate-control-plane]]` · `[[agent-provider-policy]]`.

## The one server you need

- Code Mode server = `https://mcp.cloudflare.com/mcp`. It exposes the WHOLE Cloudflare API — ~2,500 endpoints across DNS, Workers, R2, D1, KV, Durable Objects, Queues, Workers AI, Zero Trust, and every other product.
- Three tools: `search(query)` finds endpoints, `execute(code)` runs JS against a typed representation of the OpenAPI spec + Cloudflare client, `docs(query)` searches the developer documentation.
- "Code Mode" = the model writes JS against the typed API client rather than loading a tool per endpoint — token-efficient and complete.
- In our registry it is `cloudflare-api`, `route:"direct"` ("keep direct to avoid nested Code Mode"). Never route Code Mode through a portal.

## How to use it well

- To do anything on Cloudflare: `search()` for the capability, then `execute()` JS against the typed client. Reach for `docs()` for reference before writing config.
- Prefer Code Mode over hand-rolling raw `api.cloudflare.com` fetches — it is typed, discoverable, and current.
- Default to CF-native primitives (Workers · Hono · D1 · R2 · KV · Durable Objects · Queues · Workers AI · AI Gateway · Vectorize · Browser Rendering · Containers) and drive them through Code Mode.

## What Code Mode ALREADY covers — do not add redundant domain servers

- Code Mode reaches every Cloudflare REST/GraphQL surface, so the standalone domain servers are redundant for us: Radar, AI Gateway, Workers Observability, AutoRAG / AI Search, DNS Analytics, GraphQL Analytics, Logpush, Workers Bindings, Workers Builds, Audit Logs, Cloudflare One CASB, DEX, Blog, Browser Rendering, Documentation.
- Cloudflare is itself deprecating those standalone `*.mcp.cloudflare.com` servers in favor of `mcp.cloudflare.com`. Registering them in our MCP registry is pure duplication — don't.

## The ONE exception not in Code Mode

- `cloudflare-sandbox` (`https://containers.mcp.cloudflare.com/mcp`) — the Containers/Sandbox MCP spins up an ephemeral interactive dev sandbox and runs code in it. That is a data-plane runtime session, not a REST call, so Code Mode cannot do it.
- It is registered `route:"direct"`, `auth:"oauth"`. It is the only first-party CF server worth adding alongside Code Mode.

## Auth

- Prefer OAuth (browser/dashboard login, subscription-free) or a scoped `CLOUDFLARE_API_TOKEN` per `[[cloudflare-native-provisioning]]`.
- Never use or resurrect the quarantined global API key. For keyless Workers-AI/media gen the wrangler OAuth token path in `[[infisical-profile-topology]]` applies.

## Verify

- When a task needs Cloudflare work, confirm the agent reached for Code Mode (search/execute/docs) rather than inventing endpoints.
- A new "add a Cloudflare MCP" request is almost always already covered by Code Mode — check this rule before adding anything but `cloudflare-sandbox`.

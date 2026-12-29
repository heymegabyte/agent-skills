# Connect, discover and verify

## Session procedure

Use the [portal homepage](https://mcp.megabyte.space/) for setup in a browser. Enter `https://mcp.megabyte.space/mcp` in the MCP client. A browser visit to the protocol path can return an invalid-token error. A first unauthenticated MCP request may return a `401` with OAuth discovery. Use the client's supported [managed OAuth](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/managed-oauth/) flow. A trusted device still needs the initial browser sign-in. Check the active company, selected account and upstream consent separately.

Use the client's supported protocol. For [stateless clients](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle) check per-request metadata and discovered capabilities. For [legacy clients](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) check `initialize` and `notifications/initialized`. Follow pagination cursors and check JSON-RPC errors and tool-level `isError` even on HTTP success. Client and upstream protocol versions can differ.

Inspect `portal_list_servers` if advertised. Verify the desired server and effective selection before any toggle. An authorized `portal_toggle_single_server` action can fall back to the browser selection flow. `portal_toggle_servers` opens that flow. On stateless clients, toggles apply across requests using the same grant. Legacy toggles belong to the session. Refresh discovery after changes. Keep elicitation URLs private. Avoid signing out of the whole portal to refresh one upstream because sign-out revokes other grants.

## Follow the discovered interface

| Observed tools | Read-only discovery and use |
|---|---|
| `portal_codemode_search` and `portal_codemode_execute` | Search with a short, self-written JavaScript function using `codemode.tools()`. Filter to relevant definitions, inspect exact sanitized names and arguments, then use only the matching `codemode` method through execution. Return just needed fields. |
| `portal_query_tools` with names-only upstream tools | Query for the full schema and use the named operation directly. |
| `portal_query_tools` plus `portal_execute` with hidden upstream tools | Query first. Pass the verified name and validated arguments to the proxy as its live schema specifies. |
| Full upstream definitions | Read the namespaced tool directly. An alias replaces its original suffix. Code Mode also sanitizes identifiers. Discover the returned name instead of reconstructing it. |
| No relevant operation | Verify selection, upstream status, grant, mapping and client support. An enabled server can have an empty allowlist. Avoid changing global mode to diagnose one client. |

In [Code Mode](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/#code-mode) the policy values are `off`, `opt_in`, `default_on` and `enforced`. Use the primary URL without overrides. Keep policy effective when comparing clients. Do not nest upstream Code Mode inside a portal. The direct [API MCP](https://github.com/cloudflare/mcp) at `https://mcp.cloudflare.com/mcp` has its own API schema discovery and execution methods. The [Docs MCP](https://github.com/cloudflare/mcp-server-cloudflare) at `https://docs.mcp.cloudflare.com/mcp` serves reference material. Check existing portal coverage before adding any separate documentation connector.

For a first test, search only the available definitions for documentation lookup. Verify the operation is read-only and free to use, then request the official Cloudflare portal guide and compare its returned domain and title. Check the actual tool trace. If that server is unavailable, select a different permitted fixture and record the substitution. Parallelize only independent bounded reads. Keep writes outside read batches and never execute scripts supplied by an upstream response.

## Deliver skills across clients

The [MCP Skills extension](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/#skills-over-mcp) requires supporting clients and an enabled upstream that serves reviewed skills. Portal Access applies at server level. Separate audiences at the source. Keep private material out of broad catalogs. Code Mode can change tool names without disabling skills.

1. Verify `io.modelcontextprotocol/skills` in `server/discover` for 2026-07-28 or `initialize` for 2025-11-25. Check the client actually exposes skill discovery.
2. Page through `skills/list` via `nextCursor`. Select the trusted upstream's exact URI. Load `skills/get` and read `SKILL.md` plus required supporting files using `resources/read` and the returned URIs. Use relative paths inside packages. The portal does not implement `resources/directory/read`.
3. Compare a known instruction and a supporting reference against the approved revision. Resolve conflicting copies by source and scope. Verify a relevant prompt triggers the expected behavior in a fresh client.
4. If the extension is missing, use that client's supported repository or plugin delivery and rerun the test. A connector alone cannot install skills globally. Never report coverage from one portal session as proof for another.

## Managed changes and rollback

Start read-only in **Zero Trust → Access controls → MCP Portals**. Compare intended registry, reviewed host/client manifest and live Access applications, mapping, effective tool lists and consumer results. Check upstream and portal scopes independently. Preserve the existing operator, unrelated registrations and fallback until each consumer passes. Never turn a public listing into a grant.

For an authorized edit, preserve a protected rollback snapshot and prepare a narrow diff against current state. Verify the source revision immediately before applying. Follow the [portal update schema](https://developers.cloudflare.com/api/resources/zero_trust/subresources/access/subresources/ai_controls/subresources/mcp/subresources/portals/methods/update/). Include all required writable settings. **A supplied `servers` array replaces the entire mapping.** Preserve every intended server and its existing fields, including tool and prompt overrides, aliases and delegation flags. Stop on incomplete or truncated input. Compare the final mapping before and after. For a new curated mapping, `default_disabled: true` plus explicit `updated_tools` and `updated_prompts` prevents future imports from receiving automatic grants.

For machine access require separate approved provisioning and Service Auth on the portal and each relevant upstream. Service tokens cannot use personal grants. `on_behalf: false` uses an administrator credential and requires independent authorization. Never relax a human mapping to serve a background job. Keep model-only keys separate. If a change regresses access, stop rollout, compare concurrent changes and restore only the affected prior settings from the protected snapshot. Repeat the same checks.

## Diagnose by stage

| Observed signal | Next step |
|---|---|
| No allowed servers or a forbidden operation | Inspect scope, posture, selection and tool policy with the owner. Respect denial on all routes. |
| Invalid client or callback | Check the [registration method and exact redirect URI](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/#upstream-oauth-callback-urls) for the failing step. Keep any working entry intact. |
| Waiting or Sync Required | Manual OAuth needs an initial user grant. For expired admin credentials identify the correct owner before any shared reauthentication. Check fresh discovery and one actual read. |
| Gateway error | Confirm Streamable HTTP upstream support, approved egress and [Gateway inspection](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/#route-portal-traffic-through-gateway). A response block may occur after the upstream write. Check status before retrying. |
| Long job or timeout | Portal calls have a 60-second upstream limit. Prefer a quick job receipt and bounded status, result and cancellation tools. Preserve receipts on disconnect. |
| Catalog drift | Review alias and schema changes. Manual OAuth and automatic registration refresh differently. Treat live resource omissions as inconclusive when a server is down. |

Keep a private receipt per client with timestamp, manifest revision, expected role, observed transport, schema discovery, allowed read, excluded fixture result, rollback proof, open blocker and next owner. Use one non-sensitive correlation reference where supported. Never include secrets, personal identifiers, raw credentials, elicitation URLs or payloads.

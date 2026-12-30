# Configure and qualify the gateway

The historical deployment was [1.106.6](https://pypi.org/project/litellm/1.106.6/). The latest stable package checked on 2026-12-29 was [1.115.1](https://pypi.org/project/litellm/1.115.1/). Verify the running image digest, edition, database migrations, enabled flags and API schema. Current docs can include future features. For example, the [MCP reference](https://docs.litellm.ai/docs/mcp_config_reference) marks single-server prefix removal as 1.117.0+. Discover the names the client actually receives.

## Make one narrow Composio connection

1. **Locate the approved route.** The registry places Composio Connect exclusively on LiteLLM. Confirm the specific access group in the active operator registry, the person's membership, the authorized client and the absence of a grant to all keys. The primary Cloudflare portal serves other shared tools. Never register this service on a Cloudflare profile or switch to a direct Connect registration on failure. The legacy local `composio_health` adapter reports unverified status only.
2. **Select the server.** The gateway base is `https://llm.megabyte.space/mcp`. Use one selector over Streamable HTTP, preferably the scoped URL `https://llm.megabyte.space/mcp/composio` after confirming that alias in the deployed registry. If the approved client profile specifies header selection instead, use the base with exactly `x-mcp-servers: composio`. Keep one selector for the entire session. Verify the alias resolves to one server, excluding groups and toolsets. Never use an unscoped aggregate, competing selectors or redirects. A selector narrows discovery. Server-side authorization must independently constrain calls.
3. **Separate credentials.** Send the operator's scoped virtual key to LiteLLM through the protected `x-litellm-api-key` header using the Bearer scheme. Use only a client capable of supplying that header privately while preserving the user's OAuth flow. Never expose a master credential, forward gateway credentials upstream, or substitute a Cloudflare service identity. If the portal cannot meet these requirements leave this route unavailable and report the gap.
4. **Connect the intended human.** [Composio Connect](https://docs.composio.dev/docs/composio-connect) uses `https://connect.composio.dev/mcp` as the upstream. Preserve the registered per-human OAuth flow, verified issuer and callback. Complete consent as the intended person and verify upstream app access separately. Do not substitute static consumer credentials, project API keys, a shared account, an unattended worker or an application-created session.
5. **Bind identities.** Stored upstream credentials can be shared by keys with the same LiteLLM `(user_id, server_id)`. Verify a distinct authenticated user per human and keep each person's company, approved key identity, connected account and workflow in a private session context. Ignore untrusted UID or header overrides. Keep the MCP transport session separate from the Composio workflow session. Never share either session with other agents or users.
6. **Limit the server.** For a discovery-only pilot, adapt the following fragments to the existing registration and the intended key. They are partial examples. Review the current effective permissions, including additive groups, before authorizing changes.

```yaml
# Server registration excerpt after confirming the upstream tool names.
allowed_tools:
  - COMPOSIO_SEARCH_TOOLS
  - COMPOSIO_GET_TOOL_SCHEMAS
```

```json
{
  "object_permission": {
    "mcp_servers": ["<verified-server-id>"],
    "mcp_tool_permissions": {
      "<verified-server-id>": ["COMPOSIO_SEARCH_TOOLS", "COMPOSIO_GET_TOOL_SCHEMAS"]
    }
  }
}
```

Use the server's original names for the allowlist and the live advertised names in client calls. Check the effective grants for the key, groups, agent, user, team and organization. Empty settings may inherit or open access. Require registry `allowAllKeys: false` and confirm the effective deployment keeps public access off. Where supported, stage `general_settings.require_key_mcp_access_defined` only after inventorying inherited access and preserving approved clients. Explicitly deny MCP on model-only keys with `object_permission.mcp_servers: ["no-mcp-servers"]`.

**Promote carefully.** Search, load missing schemas and keep the same returned Composio session ID within one workflow. Confirm the account and per-app grant. The example allows discovery only. Add `COMPOSIO_MULTI_EXECUTE_TOOL` to both server and caller grants only after enforcing a server-side allowlist of nested tool slugs, active account, parameter scope and per-action approval. Enforce these inner checks in an approved policy layer on the same route. If unavailable, leave broad execution off. Keep remote bash, remote workbench and connection management outside routine grants. Do not depend on prompt instructions to constrain a multi-tool.

**Verify.** Test with two authorized staging identities and distinct harmless fixture data. Initialize fresh sessions, page through `tools/list`, inspect protocol errors and tool-level `isError`, and compare accessible tools with the policy. Each user should retrieve only its own fixture through a single approved read. Confirm the application, LiteLLM and Paperclip records agree. Test denial in a controlled policy fixture for an unknown server, disallowed action and wrong identity. Stop on any scope drift. Reconnect after an expired grant and verify the account again. A pending approval can execute automatically. On uncertainty inspect the original receipt and provider state before considering another write.

[Server grants](https://docs.litellm.ai/docs/mcp_grant_access) · [Tool filtering](https://docs.litellm.ai/docs/mcp_control) · [Per-user credentials](https://docs.litellm.ai/docs/mcp_per_user_auth) · [OAuth](https://docs.litellm.ai/docs/mcp_oauth) · [1.106.6 server implementation](https://github.com/BerriAI/litellm/blob/v1.106.6/litellm/proxy/_experimental/mcp_server/mcp_server_manager.py)

## Account for provider credits and resets

**Separate client and provider measurements.** Group protected [deployment metrics](https://docs.litellm.ai/docs/proxy/prometheus) by provider and stable deployment ID. Join deployment IDs privately to non-secret upstream credential labels and billing pools. If multiple keys share one deployment without an observed routing label, mark the split unknown. The client virtual key alias identifies a caller. It cannot identify the provider credential. Aggregate shared balances once per pool.

Track request count, successes, errors, latency, tokens, retries, fallback destination, priced spend, available balance, credit expiry and last successful reconciliation. Use [spend tracking](https://docs.litellm.ai/docs/proxy/cost_tracking) and available [provider reconciliation](https://docs.litellm.ai/docs/proxy/spend_capture_rate). For DeepSeek and promotional providers use authoritative billing or credit data at its actual account scope. Rate-limit headers show remaining requests or tokens. They cannot establish a cash balance. Keep private account details, key material and prompt contents out of telemetry.

Require fresh evidence within the approved freshness interval and enough unreserved funds for the bounded request and permitted retries. Block the affected paid deployment on expired, unknown, stale or depleted credit. Preserve healthy independent pools only if already permitted. Confirm a positive balance and fresh verification before readmission. Never reset provider spend simply because the proxy budget rolled over.

**Check fixed 30-day resets.** Both [1.106.6](https://github.com/BerriAI/litellm/blob/v1.106.6/litellm/litellm_core_utils/duration_parser.py) and [1.115.1](https://github.com/BerriAI/litellm/blob/v1.115.1/litellm/litellm_core_utils/duration_parser.py) treat `30d` as a calendar month for standardized resets. The earlier hour parser wraps large hour counts to the next day. Avoid `720h` on that build. On a compatible validated build, test `720h` with midnight UTC boundaries in isolation. Check both the initial `budget_reset_at` and two actual subsequent reset boundaries through a short February. Keep an existing fixed-period budget controller authoritative if the release cannot satisfy the interval. A trailing 30-day report, provider top-up and virtual-key reset are separate events. [Reset semantics](https://docs.litellm.ai/docs/proxy/budget_reset_and_tz)

Run this [offline check](../scripts/check_reset.py) with three consecutive **scheduled** UTC boundaries from a test fixture. Replace the sample dates with observed values to validate a deployment. It does not update the proxy.

```sh
python3 -B scripts/check_reset.py 2027-01-31T00:00:00Z 2027-03-02T00:00:00Z 2027-04-01T00:00:00Z
```

Use [the evidence checks](evidence.md) to distinguish fixed periods from calendar boundaries, reconcile settled charges and evaluate recovery in a controlled fixture.

## Rollout and recovery

Exercise a two-turn Paperclip wake with a synthetic tool result in an isolated fixture. If the selected model requires `reasoning_content` from the prior turn, verify that the deployed adapter supports continuation. For a custom auto-router such as `paperclip/auto`, inspect the explicit group entry in `router_settings.fallbacks`. The global `default_fallbacks` setting alone has failed on this path. Test a compatible approved non-thinking destination within the same budget. Confirm one completed task, no duplicate tool effect, the intended model and the actual cost. Keep private reasoning out of receipts. If the fallback is unqualified, pause the failing route and preserve the task for reconciliation.

Capture a private configuration baseline and tested restore point. Validate the selected release and migrations in staging. Verify [readiness](https://docs.litellm.ai/docs/proxy/health), client model discovery and one authorized low-cost request. Confirm actual routing, classifier cost, [fallback limits](https://docs.litellm.ai/docs/proxy/reliability), usage and shared counters. Separate an edge challenge from a proxy refusal. Respect cooldowns and bounded attempts. Stop on denial, budget failure, unexpected provider or uncertain write. Keep access and mandatory spend checks fail-closed during dependency failures. Test tracing independently.

Roll out to one approved client first. Compare latency, error rate, spend and grants with the baseline. On regression pause expansion, restore compatible image and configuration, apply the approved database recovery procedure if necessary and repeat the same checks. Keep revoked credentials revoked.

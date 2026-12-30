---
name: mcp-estate-control-plane
description: "Use when checking the MCP inventory or routing and migrating MCP servers, client configurations, Cloudflare portals or LiteLLM access profiles through mcp.megabyte.space. For OpenClaw worker diagnostics use openclaw-integration."
priority: 3
triggers:
  - MCP estate
  - MCP inventory
  - MCP portal
  - MCP portals
  - MCP access profiles
  - mcp.megabyte.space
---

# MCP Estate Control Plane

Apply `~/.agentskills/rules/homelab-routing.md` for fleet identity, browse.tools priority, MCP fallbacks, Linear pointers and isolated task boot.

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2300 -->

Use `heymegabyte/mcp.megabyte.space` for intended routes and grants. Read its current `AGENTS.md`, registry and relevant OpenSpec change. Compare with authorized live inventory before claiming an upstream is enabled. Report missing live evidence explicitly.

## Authorized project writes

- Start inventory and review read-only. Identify the caller, project, target, operation and expected effect before any change.
- For approved implementation, use an existing write-capable interactive identity scoped to the project and operations. Reuse valid grants for routine reversible edits.
- Provision only when authorized. Limit grants to the named identity and tools. Keep shared profiles, unattended workloads and model-only keys unchanged.
- Prefer MCP for recurring work. Use a scoped API for an occasional gap only within the same authorization. Honor denials across both paths.
- Check spending, external communication, irreversible effects and access changes separately. Retain rollback and verify writes by readback before retrying.
- Review owners, scope, exposure, expiry and rotation with the [service checklist](references/service-routing.md). Contain exposure within granted authority and surface remaining remediation.

## Routing contract

For multi-client work start with [Swarmlink](../skills/swarmlink/SKILL.md). For [Composio](../skills/composio-mcp/SKILL.md) use the approved operator-only [LiteLLM route](../skills/litellm-routing/SKILL.md) with per-human OAuth. Keep it out of portal profiles and shared worker credentials. Use [Cloudflare portal checks](../skills/cloudflare-portal/SKILL.md) to distinguish upstream registration from a working grant.

Choose the endpoint by caller and risk. Verify deployment, membership and purpose before using any profile in this historical matrix. Never fall back to a broader portal when selection or authorization fails.

| Caller and purpose | Endpoint | Access |
| --- | --- | --- |
| Approved interactive development | `https://mcp.megabyte.space/mcp` | Human OAuth and posture |
| Unattended workload | `https://automation.mcp.megabyte.space/mcp` | Unique workload token |
| Non-production human testing | `https://sandbox.mcp.megabyte.space/mcp` | Sandbox deployment is unverified. Verify before explicit installation. |
| Privileged operator | `https://ops.mcp.megabyte.space/mcp` | Explicit installation and upstream step-up |
| Human promotion checks | `https://canary.mcp.megabyte.space/mcp` | Explicit installation |

- Put shared remote HTTP servers behind [Cloudflare MCP portals](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/) for centralized policy, OAuth and audit. Keep host GUI, BrowserMCP, filesystem and shell tools local and lazy.
- The primary portal uses [Code Mode](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/#code-mode) by default (`default_on`). Check live policy before reconciling older registry or Terraform settings.
- A bare `/mcp` URL inherits portal policy. Under `default_on`, `?codemode=off` opts out for that client. Verify the effective URL and tool discovery separately from profile labels. Preserve all access restrictions.
- Keep Cloudflare API Code Mode direct. Avoid nesting it in portal Code Mode.
- Use [LiteLLM](https://docs.litellm.ai/docs/proxy/access_management/mcp) for model routing and scoped application execution. Check `require_key_mcp_access_defined` and set `object_permission.mcp_servers` to `["no-mcp-servers"]` on model-only keys. Verify effective denial.
- Preserve caller identity at both authorization decisions before combining planes. Managed app connectors need separate endpoint and scope qualification.
- If supported, select by host class and client kind in `generated/profiles/index.json`. The `macos-human`, `ubuntu-human`, `macos-automation` and `ubuntu-automation` manifests are `canary-opt-in`.
- The `canary-human`, `sandbox-human` and `ops-human` profiles are `explicit-only`. Reject selector or source digest drift. Keep machine Infisical projects and tokens separate.
- Record registration separately from authorization. Public GitHub endpoint or repository discovery grants no portal, server, tool or profile access. Require a reviewed grant and live authorization evidence.
- Treat Brandfetch as a paid read, default-disabled and canary-only by policy even if advertised elsewhere with per-human OAuth/DCR. Allow only `brand_search`, `get_brand_data`, `get_brand_context` and `build_logo_urls`. Recheck new tools before any grant.

## Clean up duplicate registrations

- Authenticate `megabyte-primary` in the affected client first. Check the active caller, endpoint, required tools and a permitted read-only call for each upstream.
- Check DataForSEO, Context7, Cloudflare Docs and Sentry for overlap. A disabled local server may still appear in `/mcp`. Remove only confirmed duplicates.
- Keep unique tools, narrower grants and working fallbacks. Verify the remaining configuration and repeat discovery in a fresh client. Leave grants and other clients intact.
- For `invalid_client`, compare the upstream endpoint, OAuth metadata and callback, then correlate the attempt with provider events. Preserve working direct access.
- Shared server authentication may replace an administrator credential. Confirm the account and authority before changing it. Keep OAuth URLs and secret values out of diagnostics.

## Identity contract

- WARP supplies device posture and private routing. Humans authenticate through Access browser OAuth and complete required upstream grants.
- Require Service Auth for each workload at the portal and each linked upstream. A service token cannot supply per-user OAuth. Use `on_behalf=false` only for approved admin credentials.
- Resolve the selected manifest's machine headers at launch through the approved broker. Reject missing, empty, expired, shared or cross-host references.
- Enforce direct upstream protection independently. Keep credentials out of generated files, Git, logs and verification receipts.

## Change workflow

1. Inventory actual client registrations and running processes using sanitized fields. Identify each consumer, its transport and the predecessor route.
2. Edit the canonical registry first. In the control-plane checkout run `npm run generate`, `npm run check` and `npm test`. Review drift and preserve unrelated entries.
3. Merge the selected manifest atomically, pinned to the recorded digest or revision. Keep a protected rollback copy. Do not reconstruct grants from endpoint lists.
4. Verify [protocol readiness](references/architecture.md#protocol-readiness) using per-request metadata on MCP 2026-07-28 and the initialization handshake on legacy clients. Check JSON-RPC errors and tool results. An `isError: true` result means tool failure even on a successful HTTP response.
5. Shadow one upstream at a time, then test the canary. Check `tools/list` and one allowed read. Confirm a forbidden tool is absent and a direct call is denied using a harmless test fixture.
6. Test expiry, revocation, outages and rollback. Use job, status, cancel and result tools for work that may exceed the portal's 60-second upstream timeout.
7. Prove the Cloudflare-native baseline with home Internet, LAN origins, their tunnels, Coolify, Proxmox and workstation sessions unavailable. Repeat readiness, discovery, allowed read and denial checks.
8. Keep the predecessor until every named live consumer has a [cutover receipt](references/architecture.md#required-evidence) with the manifest digest, endpoint, protocol, authorization outcomes and tested rollback.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

For implementation work on reusable MCP integrations, follow `rules/theme-tools-skill-integration.md` and the `mcp-estate-control-plane` entry in `config/theme-tools-skill-map.json`. Keep deployment settings and decisions with their owners. This guidance grants no additional permissions.

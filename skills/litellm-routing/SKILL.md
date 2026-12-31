---
name: litellm-routing
description: "Use when routing LiteLLM models, workload keys, budgets and fallbacks."
triggers: ["LiteLLM MCP", "LiteLLM routing", "LiteLLM budget", "LiteLLM gateway"]
---

<!-- budget: ~1100 -->

# LiteLLM routing

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

Follow the active repository's `rules/agent-provider-policy.md`, the LiteLLM gateway operator guide and `mcp-estate-control-plane` when available. Verify the approved caller, purpose, route, version and budget before sending data.

## Pick the right service

| Purpose | Route |
|---|---|
| Interactive remote tools | Prefer the Cloudflare One portal `https://mcp.megabyte.space/mcp` with its current user and upstream grants. Keep Cloudflare API Code Mode direct. Preserve native connectors with narrower grants or a necessary capability. |
| Composio through LiteLLM | Use only the operator-authorized LiteLLM server `composio` with per-human OAuth. Select `https://llm.megabyte.space/mcp/composio` after checking the live alias. No Cloudflare profile serves this route. Follow [the connection procedure](references/gateway.md). |
| Internal model inference | Use the approved proxy base `https://llm.megabyte.space/v1`. Keep internal traffic off Cloudflare AI Gateway. Preserve the separate customer-facing product policy. |
| Paperclip and Orca | Paperclip owns assignments, budgets and approval. Orca can distribute bounded work within an assignment. Keep secrets with each authorized runtime. If Orca is absent, use approved native workers or work serially with the same limits. |

## Choose a model

- For bounded text implementation, use the approved OpenCode launcher with `litellm/deepseek-v4-pro` when qualified. For a configured Paperclip integration use the approved routine alias, historically `paperclip/normal`. Check actual deployment and credit before dispatch. Simple cloud-eligible work may use a qualified Legion vLLM backend through `hybrid-coder`. It can fall back to DeepSeek. Keep Omen dedicated to Kasm and capacity-gated repository indexing.
- Keep interactive Claude Code, Codex and Gemini on approved subscriptions. Route visual acceptance to a vision-capable frontier client, preferably Gemini. Do not convert a missing subscription into API billing.
- Preserve the authorized proxy-only promotional tier. `paperclip/auto` may charge a classifier even when it stays on the ordinary model. Reserve escalation to `paperclip/premium` for justified work with fresh credit, budget and confirmed fallback destinations. Keep premium credentials inside the proxy.
- Use scoped virtual keys. Model-only credentials require the estate's explicit `no-mcp-servers` restriction. A zero budget setting confers no spending authority. Pause a depleted, stale or unpriced paid route until independently verified. Never redirect to an unapproved provider.

## Bound the request

- Check Legion GPU headroom, queue, authenticated generation and the gateway tunnel. Count system text, history, tool schemas and reserved output against 8,192 tokens. When full or unavailable, defer local-only work. For other requests choose an allowed capable deployment.
- Use one shared `auto` router and its `default` alias only with premium authority. Verify adaptive selection stays within the classified tier. For an image, check a synthetic code on an actual image, its serving deployment and the next text turn. Deny incompatible fallback.
- Reserve provider, company, task and worker cost before dispatch. Count every attempt, tool and classifier. Stop on denial, ambiguous execution or unknown pricing. Avoid nested retries. Compare cost per accepted result, time to first token, tail latency, quality and native cache usage on matched samples before changing routing. Keep private prefixes isolated.
- Compare both workers with the approved settings after reload. Require a separate scoped MCP identity and confirm model-only denial. Check new and existing keys independently.

## Missing credential recovery

After approved vault, broker and API checks, try browse.tools where appropriate. For an existing Chrome login use Browser MCP, then cua-driver on an authorized desktop outside Legion. Follow [credential recovery](../../rules/secret-auto-provisioning.md#recover-missing-provider-credentials) before declaring a blocker. Verify the tenant, use protected provider-to-vault transfer and test the actual consumer. Never expose secrets or reuse session cookies.

## Verify before reporting

Check gateway readiness, then authorized client discovery, then a bounded synthetic inference only with spend authority. Verify the actual provider deployment and billable usage. For MCP verify server scope, tool schema, user, account and one benign read independently. Never replay a pending or uncertain mutation through another client.

Report the operation, sanitized route and time, observed result, confirmation source and remaining gaps. Use [gateway setup and recovery](references/gateway.md), [30 ranked checks](references/controls.md) and the [offline reset check](scripts/check_reset.py). No live configuration is established by these files.

For a billing discrepancy, failed continuation or routing pilot, use the [offline evidence checks](references/evidence.md). Compare provider and proxy reset windows separately. Keep uncertain charges and incomplete traces visible.

For material work, follow [the parallel delivery workflow](../../rules/parallel-multi-swarm-orchestration.md).

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

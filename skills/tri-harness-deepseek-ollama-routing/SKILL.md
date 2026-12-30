---
name: tri-harness-deepseek-ollama-routing
description: "Use when routing routine heartbeat work or bounded implementation tasks from Claude Code, Codex or OpenCode to DeepSeek or local Ollama through Claw Router (cr) and LiteLLM. Keep frontier reviews on qualified providers."
---

<!-- budget: ~1300 -->

# Route work across Claude Code, Codex and OpenCode

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

## Choose a route

- Apply `rules/agent-provider-policy.md`. Reserve OpenSpec authorship, architecture, security review and independent sign-off for qualified frontier providers.
- Send bounded implementation to OpenCode with an explicit approved model. Keep task permissions, data boundaries and tests attached to the change.
- Treat `cr` profiles and LiteLLM aliases as local configuration. Verify the effective provider and any [fallbacks](https://docs.litellm.ai/docs/proxy/reliability) before sending restricted material.
- A hybrid alias can use a remote fallback. For local-only work require a verified local route with remote fallback disabled.

## Check the selected client

Run the applicable check locally. Keep account details out of logs and handoffs.

```bash
~/.agentskills/bin/with-subscription-cli.sh claude auth status
~/.agentskills/bin/with-subscription-cli.sh codex login status
~/.agentskills/bin/with-subscription-cli.sh agy login --status
```

- The wrapper strips inherited billing overrides. Confirm the selected account and entitlement independently. Keep sandbox and permission controls enabled.
- [Antigravity CLI](https://antigravity.google/docs/cli/reference/) runs as `agy`. A successful status means the current account is signed in. Reuse that session.
- For a failed check, distinguish missing executable, unsupported flags and timeouts from a confirmed signed-out state. Use the approved sign-in flow only when needed.
- The wrapper supports only `--version` and `login --status` for Antigravity. Check [Gemini CLI](https://geminicli.com/docs/get-started/authentication/) separately. A shared `GEMINI.md` supplies instructions.

## Dispatch bounded work

- Check the approved model in the installed OpenCode configuration. Model discovery alone cannot prove inference access.
- From the intended checkout, use a concrete read-only task before authorizing changes. Inspect the provider, result and referenced files.

```bash
~/.agentskills/bin/opencode-deepseek.sh run --format json -m litellm/deepseek-v4-pro "List relevant test files without editing or executing them."
```

## Check OpenClaw routing

- In `control-plane/openclaw-fleet/cli.py`, `classify_task_tier` checks forced frontier and OpenSpec matches before forced throughput, scheduled wake reasons and bounded routine matches.
- Explicit provider selection and system-prompt handling affect candidate order. The adapter deduplicates candidates and tries at most two. Check both before relying on a frontier-only route.
- Record the actual provider and verification evidence. If a fallback would violate the task boundary, stop dispatch and select an authorized route.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

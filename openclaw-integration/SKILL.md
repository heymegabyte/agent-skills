---
name: openclaw-integration
description: "Use when diagnosing the persistent OpenClaw fleet, native CLI routing, skill loading, run evidence or context recovery. For product implementation load the relevant product skills."
metadata:
  version: "1.0.0"
priority: 3
triggers:
  - OpenClaw fleet
  - OpenClaw diagnostics
  - OpenClaw skill loading
  - OpenClaw CLI routing
  - OpenClaw context recovery
---
# OpenClaw fleet integration

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2100 -->

Check the active OpenClaw installation, choose an authorized route and verify delivery before reporting success.

- Use a trusted `heymegabyte/agent-skills` checkout at the approved revision. The npm archive supports discovery. Resolve repository paths from the checkout root.
- Read [runtime policy](../control-plane/RUNTIME.md) for a coding turn and [fleet operations](../control-plane/FLEET.md) for changes or recovery.
- Compare `~/.config/agent-fleet/machine.json` with the running host. Check the active workspace and skill source with [OpenClaw skills](https://docs.openclaw.ai/cli/skills).
- If a skill is missing, inspect the selected agent, search paths, duplicate names and unmet requirements before reinstalling.
- Track installation, configuration, authentication, eligibility, execution and verified delivery separately. Model discovery alone cannot prove inference access.

## Dispatch and verify

- Confirm pause state, authorization, eligibility and candidate providers before dispatch. In the checkout, see `skills/tri-harness-deepseek-ollama-routing/SKILL.md` for account status and fallbacks.
- Follow fleet policy for recurring work. Reserve GitHub `workflow_dispatch` for explicit one-off commands. Keep local CLI traffic off Cloudflare AI Gateway.
- Give each native worker bounded context and require structured evidence. Native CLIs own tool permissions and compaction. Use one desktop controller at a time.
- Treat context packets and search results as leads. Verify current files and revision before acting. Preserve interrupted work and inspect ambiguous writes before retrying.
- For code delivery, verify the report, committed tree, base ancestry and publication to main. Independently check tests and deployment before reporting success.
- Follow [fleet secret handling](../rules/fleet-secret-handling.md). Keep credentials in the consuming child. Exclude raw commands, private output and secrets from logs and Actions command files.

## Paperclip coordination

- Check the intended company and active assignment. Use [Paperclip operations](../paperclip-operations/SKILL.md) to link subtasks, blockers, participants and monitoring to the issue.
- Read the issue's actual execution policy before choosing a reviewer or approver. Use a decision request for clarification. A recommendation alone grants no new authority.

### Paperclip review verdicts

For a governed issue, read the active participant, stage and review evidence before recording a verdict. Use the installed version's normal issue update with run-scoped reviewer authority. On Paperclip 2026.1005.0, the active reviewer requests `done` with a decision comment to approve or `in_progress` with a decision comment to request changes. Read back the persisted decision and resulting stage or assignment, and verify they agree with the requested verdict. A heartbeat or narrative comment without a persisted decision leaves the verdict pending.

If the update is denied, preserve the stage, reviewer, evidence and review counters. Record the failing operation and actual authority boundary. Use the operation, stage, reviewer, failure code and authority boundary to identify repeated failures. After a repeated failure, wait for a changed method or authorized recovery. Board-owned recovery ends unattended retries for that stage. Never override the stage or impersonate a reviewer to advance it.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **OpenClaw execution.** Use [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md) with the supported wrapper and Paperclip coordination. Route bounded changes to OpenCode with DeepSeek through LiteLLM when suitable and use frontier capacity for architecture and independent review.
- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **End-of-Round Parallel Meaning & Preference Triad Extraction (`bin/triad-end-of-turn-sync.ts`)**: At the end of every prompt round (running in parallel with final verification, deployment, and reporting), extract any possible meaning, preference, architectural lesson, reusable site code, or system configuration from the current agent window and store it concurrently into **`heymegabyte/agent-skills`** (for AI skills/rules/prompts), **`heymegabyte/theme.tools`** (for reusable site/app code across the 28 canonical `@theme.tools/*` libraries), and **`heymegabyte/install.doctor`** (for reusable system/host code).

## Verify the fleet control plane

- Check the current Paperclip and OpenClaw rosters separately. Confirm plugin counts from the installation. VoiceKit is the preferred hosted voice provider.
- Treat VoiceKit and GA4 previews as unsent. Keep service health unverified until a real probe succeeds, including for Supabase, Supermemory, Composio, Mem0 and Shopify.
- The Paperclip stdio runner uses per-request MCP metadata for 2026-07-28. Older clients initialize and send `notifications/initialized` before tool discovery or calls.

### Local checks

Run from the trusted checkout using Node 24. Inspect the reported skills root before using installed adapters. The CLI defaults to a roster query when called without a command.

```bash
node --experimental-strip-types control-plane/fleet-control.ts --help
node --experimental-strip-types control-plane/fleet-control.ts promptfoo-eval
node --experimental-strip-types control-plane/fleet-control.ts voicekit-status
```

- `promptfoo-eval` runs local telemetry contract checks. `telemetry-status` reads the installed journal. Neither verifies remote ingestion.
- `voicekit-status` shows configured defaults. A null balance means usage is unknown.
- `cloudflare-telemetry-worker` emits source without deploying it. Use `converge --history` to inspect history or `converge --input round.json` to score proposals.

### Remote access and writes

- `status` and `health` query a fixed company via Paperclip. Confirm the company first. A roster count cannot establish OpenClaw delivery.
- `wiki-sync` writes three documents. Inspect partial writes after failure. Review the separate `sync` adapter before authorizing changes.
- `cloudflare-harden --dry-run` prints manifest counts only. Require authorization for each target before applying changes.
- Without a dry run or explicit zones, the installed hardener targets all visible active zones and may change account gateways. Verify scope, recovery and live outcomes.

- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

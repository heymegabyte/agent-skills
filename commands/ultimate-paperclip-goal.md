---
description: "Review the Paperclip and OpenClaw context map and prepare a goal charter for an authorized run."
---

# The Ultimate Paperclip + OpenClaw + `@theme.tools` + Agent-Skills Context, Giant Master Prompt & `/goal` Charter

---

## Part 1 — The Ultimate Hydrated Context Map (`L0–L8`)

Every autonomous run across `https://swarml.ink` (Paperclip), `https://openclaw.swarml.ink` (OpenClaw Gateway), `heymegabyte/agent-skills` (`~/.agentskills`), and `heymegabyte/theme.tools` (`@theme.tools/*` / `ui.theme.tools`) operates across **9 tightly coupled architectural layers (`L0–L8`)**:

| Layer | Canonical Scope | Live Production Source of Truth | Core Invariants |
| :--- | :--- | :--- | :--- |
| **`L0` — Edge, Host & Zero-Trust Sandbox Substrate** | `ubuntu.megabyte.space` (Proxmox VM `101`, Node `v24.22.2` native `--experimental-strip-types`), Cloudflare Named Tunnel (`agent-fleet-private-tunnel`), Cloudflare Access (`manhattan`), `cloudflare-sandbox-bridge` (`v0.7.0` at `https://bridge.swarml.ink`) | `snapshots/inventory.json`, `cloudflare-sandbox-bridge/src/security.ts` | Loopback bind `127.0.0.1:3100`; master credential scrubbing (`sanitizeSandboxExecutionEnv`); indirect prompt-injection canary detection; `leaseGeneration` fencing tokens; HMAC-SHA256 preview URLs; `9` Healthchecks.io guardians + `10` systemd timers. |
| **`L1` — PostgreSQL 17 Data Plane & Governance Triggers** | `postgres:17-bookworm` (`agent-paperclip-database-1`), Drizzle ORM schemas, sub-millisecond optimistic concurrency & auto-triage triggers | `scripts/lib/remote-converge-paperclip-recs.mjs` | `trg_paperclip_truncate_routine_trigger_ms` (eliminates sub-ms Drizzle optimistic lock starvation); `trg_paperclip_auto_populate_issue_meta` (populates assignee, Reviewers, Approvers, Monitor, Watchdog); `trg_paperclip_reopen_on_human_comment`; `trg_paperclip_decisions_questions_only`; 3 composite indexes (`idx_issues_company_identifier_lookup`, `idx_issues_company_project_origin_status`, `idx_issues_company_monitor_next_check`). |
| **`L2` — Paperclip Control Plane & 4-Surface CEO Golden Path** | `swarml.ink` (`52` active projects, `29` Paperclip specialist agents, `6` scheduled routines, `2` delivery pipelines, `154` pipeline cases, `6` status cards, `58` summary slots) | `~/.agentskills/bin/estate-ceo-command-router.ts`, `routes/issues.js`, `routes/board-chat.js` | **4 CEO Golden-Path Surfaces**: (1) Chat with CEO (`MEG-872` / conversation issues), (2) Multi-Agent Conference Room (`POST /api/board/chat/stream`), (3) Normal issue comments (`--surface issue_comment`), (4) New issue creation (`--surface issue_create`). Zero watchdog/recovery churn (`services/legacy-execution-recovery.js` skips `runtimeMode === "legacy"`; `services/task-watchdogs.js` skips `!sourceIssue.executionRunId`). |
| **`L3` — OpenClaw 35-Agent Gateway & Tri-Harness PACE Routing** | `ws://127.0.0.1:18789` (`openclaw.swarml.ink`), `35` OpenClaw units (`29` Paperclip specialists + `6` repo operators), `53` `company_skills` across `6` skill folders | `snapshots/fleet-agents.json`, `scripts/ensure-paperclip-openclaw-bridge.ts` | `0` `"Assistant"` fallback names; `timeoutSec = 900`; `12` staggered cron buckets (`0/5/10/15/20/25/30/35/40/45/50/55`); Tri-Harness PACE routing (`claude` via Claw Router `cr`, `codex`, `gemini` via Antigravity `agy`, and `opencode` via LiteLLM `deepseek-v4-pro` / `deepseek-flash` / local GPU Ollama `qwen2.5-coder:14b`). |
| **`L4` — FinOps 50-Account Unbundled Observatory (`v2.4.0`)** | `packages/fleet-usage-observatory` (`v2.4.0`), 9 interactive React 19 tabs, SSE `quotas-live` stream | `packages/fleet-usage-observatory/src/analytics/seat-arbitrage-engine.ts`, `finops-engine.ts` | `50` unbundled provider accounts/wallets (`4` active DeepSeek keys `#1–#4`, OpenAI Platform API, Daytona `$10k`, E2B `$20k`, VoiceKit `$17k`, Sentry `$5k`, Exa `$1,109.89`, Deepgram `$189.39`, Fal.ai, Replicate Org + Personal, etc.); FOCUS 1.5 multimodal billing units; OTel GenAI `v1.30.0`; Anthropic `1h` (`3600s`) vs `5m` (`300s`) KV-cache TTL eviction forensics; `pass@1` vs `pass^3` regression eval split; Monte Carlo `P10/P50/P90` runway forecast. |
| **`L5` — `@theme.tools` 28-Library Canonical Monorepo & Thin-Shell Estate** | `heymegabyte/theme.tools` (`ui.theme.tools`), `28` canonical `@theme.tools/*` libraries (Tier 1 Core `5`, Tier 2 CF-Native Absorbed SaaS Engines `15`, Tier 3 Foundational Utilities `8`) | `~/.agentskills/bin/estate-theme-tools-converge.ts`, `theme.tools.json` across `55` repositories | Capability-first package naming (never vendor brands); `consumerMode: "thin-shell"` across all `52` Paperclip projects; `5` extracted shared modules merged upstream into `@theme.tools/telemetry`, `@theme.tools/workflows`, `@theme.tools/media-video`, `@theme.tools/agent-ui`, and `@theme.tools/dataplane`. |
| Editorial release | Native project issue, approval and release receipt | Follow L6 for scoped verification |
| **`L7` — 16-State OKLCH Visual Craft & 7-Rail Observability** | W3C DTCG `2025.10` OKLCH tokens (`#060610` canvas, `#00E5FF` accent, `0.333s` motion), 6 Playwright breakpoints (`320/375/768/1024/1440/1920`), 7 observability rails | `scripts/lib/langfuse-telemetry.ts`, Coolify `10.0.0.155` Prometheus/Loki, Sentry (`23` projects) | All `16` visual states verified; pill/chip rendering (`0` `.join(', ')` strings); self-hosted WOFF2 brand fonts (`/blog/fonts/*.woff2`); `0` console/page errors across all 6 breakpoints; `0` unresolved Sentry issues across 23 projects; Langfuse `AbortSignal.timeout(2500)` (`2500ms`) + 3-strike circuit breaker + local JSONL spool. |
| **`L8` — Self-Improving `~/.agentskills` Doctrine & Parallel Triad Sync** | `rules/prompt-as-training-signal.md`, `rules/auto-integrate-recs.md`, `rules/total-convergence-and-openspec-handoff.md` | `openspec/changes/swarmlink-posture-and-observatory-convergence/`, `scripts/verify-ultimate-goal.ts` | Frontier-only OpenSpec authoring (`claude`/`codex`/`antigravity`, never `opencode`); every recommendable idea implemented in the same turn; parallel end-of-turn triad sync (`agent-skills` + `install.doctor` + `theme.tools` + Paperclip). |

---

## Part 2 — The Re-Created Precision Prompt (Elevating the Original Request)

> **Re-Created Prompt:**
>
> Scan the entire Paperclip control plane (`swarml.ink` / `ubuntu.megabyte.space`), the OpenClaw 35-agent gateway (`openclaw.swarml.ink`), the `@theme.tools` 28-package canonical monorepo (`heymegabyte/theme.tools`), and the `~/.agentskills` engineering doctrine (`skills/blog-publishing/SKILL.md` `A01–L30`, `06-build-and-slice-loop/blog-and-content-engine.md`, and `rules/theme-tools-canonical-components.md`).
>
> 1. **Verify native handling on each Paperclip surface** using scoped fixtures.
>    - **Chat with CEO (`MEG-872`)** (`POST /api/issues/:id/comments` on conversation issues)
>    - **Multi-Agent Conference Room** (`POST /api/board/chat/stream`)
>    - **Normal Issue Comments** (`POST /api/issues/:id/comments` on any issue assigned to or mentioning `CEO`)
>    - **New Issue Creation** (`POST /api/companies/:companyId/issues` assigned to or mentioning `CEO`)
> 2. **Use the native editorial workflow** for each requested project with a current site grant.
>    - Follow L6 for evidence, review, publication and reconciliation. Leave other projects untouched.
> 3. **Verify the requested release** on each authorized host.
>    - Report observed revisions, URLs, timestamps and failed checks separately.

---

## Part 3 — The Glorious, Beautiful, Multi-Level Giant Master Prompt (Top High-Leverage Recommendations Across Every Layer `L0–L8`)

Below is the synthesized **Giant Master Prompt** embedding only the highest-leverage, battle-tested architectural recommendations at every single level of the application (`L0` through `L8`):

```markdown
# GLORIOUS MULTI-LEVEL MASTER PROMPT: TOTAL CONVERGENCE ACROSS PAPERCLIP, OPENCLAW, @THEME.TOOLS & THE 52-PROJECT ESTATE

Operate as the Principal Frontier Architect across `swarml.ink` (Paperclip), `openclaw.swarml.ink` (OpenClaw), `heymegabyte/agent-skills` (`~/.agentskills`), `heymegabyte/install.doctor`, `heymegabyte/theme.tools` (`@theme.tools/*` / `ui.theme.tools`), and all 52 Paperclip projects. Execute the `CREATE → RENDER/EXECUTE → EXPERIENCE → CRITIQUE → MODIFY → COMPARE` micro-loop across every layer below and ship every recommendable improvement in the same pass:

## Level 0 (L0) — Edge, Proxmox Host, Zero-Trust Tunnel & Cloudflare Sandbox Bridge (`v0.7.0`)
1. **Zero-Trust Loopback & Named Tunnel Discipline**: Bind Paperclip (`127.0.0.1:3100`), OpenClaw (`127.0.0.1:18789`), and Postgres (`127.0.0.1:54329`) strictly to loopback behind `agent-fleet-private-tunnel` and Cloudflare Access (`manhattan` team), with `NODE_OPTIONS=--use-system-ca` and `NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/managed-warp.crt` propagated to all plugin workers.
2. **Lethal-Trifecta Sandbox Containment (`cloudflare-sandbox-bridge` v0.7.0)**: Scrub all master credentials (`sanitizeSandboxExecutionEnv`) before sandbox execution, enforce monotonic `leaseGeneration` fencing tokens on workspace leases, scan command outputs for indirect prompt-injection canaries, and issue short-lived HMAC-SHA256 signed preview URLs (`/api/paperclip-sandbox/v1/preview`).
3. **Self-Healing Host Guardians**: Keep all 9 Healthchecks.io guardians (`pg-backup` with scratch-DB `pg_restore` verification, `docker-prune`, `resource-watch` discriminating `swap >= 92% && avail < 800MB`, `budget-watch`, `fleet-liveness`, `restore-verify`, `worktree-prune`, `claude-pool`, `r2-offsite`) and 10 systemd timers green.

## Level 1 (L1) — PostgreSQL 17 Data Plane, Drizzle Concurrency & Autonomous Governance Triggers
1. **Sub-Millisecond Optimistic-Lock Neutralization**: Maintain `trg_paperclip_truncate_routine_trigger_ms` (`date_trunc('milliseconds', ...)`) on `routine_triggers` so Drizzle `eq(updatedAt, ...)` never starves scheduled routine ticks.
2. **Zero-Touch Issue Governance Triggers**: Enforce `trg_paperclip_auto_populate_issue_meta` and `trg_paperclip_auto_attach_issue_labels` so 100% of issues automatically receive an active specialist `assignee_agent_id` (`fn_paperclip_resolve_specialist_agent()`), `project_id`, `project_workspace_id`, `goal_id`, `billing_code`, `review_policy = 'not_creator'`, Reviewers (`QA-Verification`, `AppSec`, `A11y-Auditor`), Approvers (`Architect`, `Release-Manager`, `CEO`), Monitor (`monitor_next_check_at`), and Watchdog (`SRE` / `Swarm-Dispatcher`).
3. **Human-Comment Auto-Reopen & Signal-Only Decisions**: Enforce `trg_paperclip_reopen_on_human_comment` so commenting on any `done`/`backlog`/`blocked` issue wakes the assigned agent immediately, and enforce `trg_paperclip_decisions_questions_only` so `/MEG/decisions` only surfaces genuine `ask_user_questions` items.
4. **Single-Query Control-Plane Telemetry & 14-Day Compaction**: Consolidate multi-table control-plane counts into a single subselect SQL query (eliminating `pg@9.0` concurrent query deprecation warnings), maintain the 3 composite lookup indexes on `issues`, and run `fn_paperclip_prune_operational_telemetry(14)` to prevent table bloat.

## Level 2 (L2) — Paperclip Control Plane, 4-Surface CEO Golden Path & Zero-Churn Execution Engine
1. **CEO routing** — Test chat, conference, issue comments and issue creation separately.
   Return editorial requests to native project handling. A router response cannot substitute for a release receipt.
2. **Zero Watchdog & Legacy-Recovery Churn**: In `services/legacy-execution-recovery.js`, skip `runtimeMode === "legacy"` issues so the 30-second recovery tick never spams `"escalated": 22` loops; in `services/task-watchdogs.js`, skip issues with `conversationAgentId` or `!sourceIssue.executionRunId` so idle tasks never spawn `task_watchdog_stopped_subtree` cancelled runs.
3. **Trunk-Based `shared_workspace` Execution**: Enforce `execution_workspace_policy = {"enabled": true, "defaultMode": "shared_workspace"}` across all 52 projects so agents commit, PR, auto-merge, and deploy directly on `main` without orphaned worktree drift.

## Level 3 (L3) — OpenClaw 35-Agent Gateway, 53 Company Skills & Tri-Harness PACE Routing
1. **Spawn-Broker Capacity & Failover Hardening**: Enforce `timeoutSec = 900`, spread agent heartbeats across 12 staggered 5-minute cron buckets, and patch `server-node-2.js` (`execute.js` + `paperclip-openclaw-bridge`) with benign child-cleanup grace and automatic Tri-Harness PACE failover so `ERR_SPAWN_BROKER_UNAVAILABLE` never interrupts a job.
2. **Tri-Harness DeepSeek & Local GPU Ollama Offload**: Route routine timer heartbeats and high-volume throughput tasks to `deepseek-v4-pro` / `deepseek-flash` and local GPU Ollama (`legion.megabyte.space`, `omen.megabyte.space`) across `claude` (via Claw Router `cr @litellm` / `cr @ollama`), `codex` (`-p deepseek` / `-p ollama`), and `opencode`, reserving Frontier subscription seats (`claude`, `codex`, `gemini`) for OpenSpec authoring, architecture, security audits, and executive synthesis.
3. **100% Roster & Skill Hygiene**: Maintain all `29` Paperclip agents and `35` OpenClaw units with explicit `identity.name`/`theme`/`emoji` (`0` `"Assistant"` fallbacks) and all `53` `company_skills` (`emdash/local/blog-publishing`, `hyperframes*`, `media-use`, `remotion-to-hyperframes`, `tri-harness-deepseek-ollama-routing`) across `6` canonical skill folders.

## Level 4 (L4) — FinOps 50-Account Unbundled Observatory (`v2.4.0`), FOCUS 1.5 & 1h KV-Cache Forensics
1. **Unbundled 50-Account Ledger**: Track every distinct credential and promotional credit wallet as its own FOCUS 1.5 row (`4` active DeepSeek keys `#1–#4` with shared-wallet deduplication, OpenAI Platform API, Daytona `$10k`, E2B `$20k`, VoiceKit `$17k`, Sentry `$5k`, Exa `$1,109.89`, Deepgram `$189.39`, Fal.ai, Replicate Org + Personal, ElevenLabs, Cartesia, Tavily, Context7, Browserbase, Cloudflare, Stripe, etc.) and compute modality-specific unit capacities (TTS characters, STT minutes, search queries, zero-out-of-pocket video pathways).
2. **1h vs 5m KV-Cache Eviction Forensics & `pass^3` Eval Split**: Continuously compute Anthropic `1h` (`3600s`) vs `5m` (`300s`) multi-agent KV-cache TTL eviction risk (`fiveMinuteTtlEvictionRiskPct`, `ttlUpgradeSavingsDollarsPerMonth`), OpenTelemetry GenAI `v1.30.0` spans (`gen_ai.usage.reasoning.output_tokens`, `gen_ai.agent.cost_per_resolved_issue_usd`), Monte Carlo `P10/P50/P90` budget glidepaths, and `pass@1` vs `pass^3` regression reliability.

## Level 5 (L5) — `@theme.tools` 28-Library Canonical Monorepo & Thin-Shell Consumer Estate
1. **Single Canonical Home (`@theme.tools/*`)**: Source all reusable UI components, themes, utilities, and CF-native SaaS engines from the 28 Default `@theme.tools` Libraries (Tier 1 Core: `themes`, `ui`, `blog`, `catalog`, `testing`; Tier 2 CF-Native SaaS Engines: `workflows`, `integrations`, `social`, `scheduling`, `signing`, `forms`, `links`, `keys`, `notifications`, `crm`, `inbox`, `billing`, `status`, `kb`, `dataplane`; Tier 3 Foundational Utilities: `telemetry`, `auth`, `flags`, `agent-ui`, `seo-geo`, `media-video`, `crawl-research`, `i18n-a11y`).
2. **Opportunistic Upstream Extraction & Thin-Shell Consumers**: Keep all 55 repositories bound via `theme.tools.json` (`consumerMode: "thin-shell"`) and extract any reusable logic upstream into `heymegabyte/theme.tools` in the same turn.

## Level 6 (L6) — Project editorial workflow

1. Use [blog publishing](../skills/blog-publishing/SKILL.md) and its [release checks](../skills/blog-publishing/references/publishing-operations.md).
   Record the responsible project, host, native issue, grant, author, approval and exact revision.
2. Store real source snapshots, limitations, editorial decisions and measurements with the article.
   Provide text equivalents for charts. Use dates and structured data that describe the visible article.
3. Use the project's authorized publishing path. Reconcile uncertain writes against the release receipt before retrying.
   A topic suggestion, generated preview or successful HTTP status alone cannot establish a release.
4. Read the canonical article, index and feed twice. Check the expected revision and canonical link.
   A fresh missing slug must return 404. Preserve discrepancies and stop on stale or unrelated content.
5. For readback only, a trusted owner module can bind `createPublishedBlogReader(source)` from `bin/estate-blog-publish.ts`.
   Supply synchronous scope, approval, receipt and revision reads from independent authoritative records.
   Compare SHA-256 over the exact stored UTF-8 document and Plate JSON. Never derive approval from the article.
   The metadata-only builder refuses release output. The retired CLI exits with code 78.

## Level 7 (L7) — 16-State OKLCH Visual Craft, 6-Breakpoint Zero-Error Gate & 7-Rail Observability
1. **Per-Element Visual Craft Floor**: Enforce W3C DTCG `2025.10` OKLCH tokens (`#060610` canvas, `#00E5FF` accent, `#50AAE3` secondary, `#7C3AED` violet), `16` interactive visual states with `0.333s cubic-bezier(0.22, 1, 0.36, 1)` reduced-motion-safe transitions, `:focus-within` container rings, and pill/chip array rendering (`0` `.join(', ')` strings).
2. **6-Breakpoint Playwright & 7-Rail Observability Gate**: Verify `320px`, `375px`, `768px`, `1024px`, `1440px`, and `1920px` viewports with `0` `console.error` messages and `0` `pageerror` exceptions; enforce `AbortSignal.timeout(2500)` (`2500ms`) + 3-strike circuit breaker + local JSONL spooling on all Langfuse traces; maintain `0` unresolved Sentry issues across all 23 projects; and stream host/container telemetry to Coolify Prometheus (`10.0.0.155:9090`) and Loki (`10.0.0.155:3100`).

## Level 8 (L8) — Self-Improving `~/.agentskills` Doctrine, Frontier OpenSpec & Parallel Triad Sync
1. **Frontier-Only OpenSpec & Parallel Triad Sync**: Author all OpenSpec specifications (`proposal.md`, `design.md`, `tasks.md`, `specs/`) exclusively with Frontier Architects (`claude` / `codex` / `antigravity`, never `opencode`), sync linked issues to Paperclip (`openspec-paperclip-sync.ts`), and propagate every reusable lesson in parallel across `heymegabyte/agent-skills`, `heymegabyte/install.doctor`, and `heymegabyte/theme.tools` before ending the turn.
```

---

## Part 4 — The Ultimate `/goal` Prompt (Copy-Paste Autonomous Execution Charter)

Use the `/goal` command below whenever you want the agent to run autonomously end-to-end across Paperclip, OpenClaw, `@theme.tools`, and all 52 projects until every layer (`L0–L8`) is 100% converged, live-verified, committed, and pushed:

```markdown
/goal Execute Total 9-Layer (L0–L8) Autonomous Convergence across Paperclip (`https://swarml.ink` / `ubuntu.megabyte.space`), OpenClaw (`https://openclaw.swarml.ink`), `heymegabyte/agent-skills` (`~/.agentskills`), `heymegabyte/install.doctor`, `heymegabyte/theme.tools` (`@theme.tools/*` / `ui.theme.tools`), and all 52 Paperclip projects:

1. **L0–L3 Control Plane, Database & OpenClaw Zero-Churn Verification**:
   - Audit `ubuntu.megabyte.space` (`agent-paperclip-database-1` + `paperclipai.service` + `openclaw-gateway.service`). Ensure `0` failed/timed-out/interrupted/cancelled `heartbeat_runs`, `0` legacy recovery or watchdog escalation loops, `0` `"Assistant"` fallback names across all 29 Paperclip agents and 35 OpenClaw units, `53` active `company_skills` across 6 skill folders, and `900s` bounded timeouts across 12 staggered heartbeat buckets.
   - Test each supported prompt class on all four surfaces using fixtures. Verify that editorial requests return
     an unhandled result and reach the native project workflow without a synthetic reply or a publication side effect.

2. **L4–L5 FinOps 50-Account Observatory (`v2.4.0`) & `@theme.tools` 28-Library Thin-Shell Convergence**:
   - Verify all 50 unbundled accounts/wallets, FOCUS 1.5 multimodal billing units, OTel GenAI v1.30.0 telemetry, 1h KV-cache TTL eviction diagnostics, `pass^3` regression eval split, and the 12-point Observatory self-test.
   - Run `~/.agentskills/bin/estate-theme-tools-converge.ts` across all 55 repositories so every project maintains a valid `theme.tools.json` (`consumerMode: "thin-shell"`) bound to the 28 canonical `@theme.tools/*` libraries with all shared logic extracted upstream into `heymegabyte/theme.tools`.

3. **L6 editorial release verification**
   - Test a permitted project and a denied project with fixtures. A denied grant must produce no publication.
   - Compare the stored article and Plate revision to the approved release. Check the live results as described in L6.

4. **L7–L8 6-Breakpoint Playwright Zero-Error Gate, 2500ms Fail-Open Langfuse, Sentry Zero-Error Sweep & Triad Sync**:
   - Verify `320px`, `375px`, `768px`, `1024px`, `1440px`, and `1920px` viewports in headless Chromium with `0` `console.error` messages and `0` `pageerror` exceptions.
   - Verify `0` unresolved Sentry issues across all 23 Sentry projects and `2500ms` fail-open Langfuse circuit breaker compliance.
   - Run `npm run verify:goal` (`scripts/verify-ultimate-goal.ts`) and `npm test` until 100% of checks across all 9 layers (`L0–L8`) pass, sync OpenSpec + Paperclip, and commit and push all changes cleanly to `origin/main`.
```

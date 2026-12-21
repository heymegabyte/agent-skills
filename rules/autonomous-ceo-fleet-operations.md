---
name: autonomous-ceo-fleet-operations
description: "Use when operating the Paperclip company CEO agents — audit the portfolio, drive unfinished projects to completion across the compute pool, verify convergence with the three-lens gate, and shift finished projects to maintenance."
last_reviewed: 2026-12-20
priority: 2
pack: core
triggers:
  - "ceo"
  - "fleet"
  - "paperclip"
  - "portfolio"
  - "swarml"
  - "converge"
  - "convergence"
  - "control plane"
  - "maintenance mode"
  - "chatops"
  - "heartbeat"
paths: ["*"]
---

# Autonomous CEO Fleet Operations — Audit → Scale-to-Completion → Converge → Maintain

The operating doctrine for the Paperclip company CEO agents (`swarml.ink` control plane). The CEO is an
always-on executive that AUDITS the portfolio, recognizes the ecosystem's maturity, DRIVES every
unfinished project to completion across the compute pool, VERIFIES convergence with a three-lens
inspection gate, handles DISCORD/SLACK chatops, and shifts finished projects into low-touch
maintenance. It orchestrates and delegates; it never hand-codes. This is the capstone over the
swarml.ink `docs/supreme-commander.md` + `docs/ceo-heartbeat-prompt.md` (v12) control-plane doctrine.

Cross-links: `[[agent-provider-policy]]` · `[[verify-against-source-of-truth]]` · `[[goal-hook-unsatisfiable-terminus]]` ·
`[[complete-saas-before-first-review]]` · `[[browser-profile-unblocks-gated-actions]]` · `[[kill-switch-covenant]]` ·
`[[evidence-gated-autonomous-orchestration]]` · `[[parallel-multi-swarm-orchestration]]`.

## Audit first — name the real bottleneck (it is flow, not compute)

- Every mission starts with a grounded audit: per project classify EMPTY (no goal) · BUILDING (open work) ·
  CONVERGED (shippable + gates green). Count idle vs running workers, blocked vs in_progress issues, and the
  age of stuck work. Report evidence, never assertion (`[[verify-against-source-of-truth]]`).
- The recurring early-stage failure is CLOGGED FLOW, not missing compute: work assigned-but-blocked, idle
  workers, `adapter_failed`/`setup_failed` issues, and a monitor routine spamming duplicate issues. Unblock
  flow FIRST — reconcile stale `in_progress`/`blocked`, dedupe duplicate monitor issues, fill idle workers.
- When the Paperclip adapter execution path is broken, DO NOT wait on it — drive real repos via the
  independent `fleet-worker.sh` path (clone → code → commit → review-branch) which bypasses the adapter.

## Scale to completion, then maintain (the two modes)

- EARLY-STAGE mandate: get every unfinished product repo to completion as fast as the pool allows, then
  drop it to MAINTENANCE. "Finished" is a milestone, not a terminus.
- MAINTENANCE cadence for a CONVERGED project: dependency updates (Renovate/Dependabot-class), security
  patches, uptime/error watch, and the occasional take-it-further goal — NOT constant rebuilds.
- Target the real PRODUCT repos for completion; infra/platform repos (the control plane itself, fixtures)
  are maintained, not "finished-and-shipped" like a customer product.

## Capacity-aware delegation (the dispatch rule)

- Free-local-first tiering: local Ubuntu desktops (omen/legion/VM) FIRST → E2B/Daytona burst only when the
  local pool saturates. Each worker gets an ISOLATED checkout and commits from its own place.
- Model routing: default executor = opencode + DeepSeek-v4 (`litellm/paperclip/normal`); trivial subtasks →
  free vLLM (`litellm/hybrid-coder`); architecture/review/judgment → `litellm/paperclip/auto`.
- VISUAL/multimodal QA → Gemini first, then Codex/Claude — NEVER opencode (text-only, cannot see). A frontier
  model ALWAYS authors OpenSpec — never opencode (`[[agent-provider-policy]]`).
- Match work to capacity: cap per-host concurrency; back-pressure QUEUES the overflow, never blocks other
  projects. One coherent verified slice per repo per pass; re-fire for the next.

## Convergence inspection gate (three lenses — run before closing ANY goal)

- TECHNICAL — live prod 200 + `/api/health` (where exposed) + security headers (HSTS/CSP/X-CTO) + Lighthouse
  a11y≥90 / perf≥90 where the tool is available.
- REGULAR — every changed route renders REAL content (not a soft-404 / blank shell), and the core user
  journey passes against the live URL.
- VISUAL — capture a real screenshot and route it to Gemini/Codex/Claude for a design-rubric score ≥9/10
  (never opencode). A green render alone is not convergence.
- Tool: `scripts/converge-inspect.sh --url <prod> [--routes ...]` runs the technical+regular legs + captures
  the screenshot (shot-scraper / CF Browser Rendering / Playwright, fail-soft) and emits a uniform-JSON
  verdict. A capability the host lacks reports `skip`, never a silent pass.
- Converged = all three lenses green with FRESH EXTERNAL evidence. Otherwise re-dispatch a fix — don't close.
  Regression → roll back (wrangler rollback / D1 Time Travel), don't debug live.

## Chatops — Discord & Slack (the operator channel)

- Paperclip ships a native Discord plugin + Slack registration tables. The CEO posts a concise per-cycle
  digest (project · goal · ship evidence · converged? · next) to the company channel and ACTS on any
  operator command/question waiting there each heartbeat.
- The bot TOKEN is owner-gated (`[[browser-profile-unblocks-gated-actions]]`): connect via the owner's
  authenticated Discord/Slack console (or the browser-profile unblock path), register the channel, then the
  CEO drives it. Surface the exact connect step once; never loop on the missing token.
- High-risk actions (prod deploy of unvetted code, destructive data, spend) post an approval request with
  Approve/Stop affordances — human-in-the-loop via chatops, not a blind auto-merge (`[[kill-switch-covenant]]`).

## The completion-drive tools (installed on the fleet host)

- `fleet-worker.sh --repo <dir> --goal "<text>" [--push]` — one worker, isolated checkout, `opencode run
  --auto` on the funded rail, commits from its own place; `--push` opens a review branch/PR (prod merge stays
  gated). Headless opencode REQUIRES `--auto` or it writes nothing.
- `fleet-dispatch.sh [--repos a,b] [--max-per-host N] [--push]` — resolves each repo's clone URL (explicit >
  Paperclip `projects` row > `github.com/heymegabyte/<name>.git`) + goal (top open issue > default completion
  goal) + prod URL (domain-named repo → `https://<domain>`), dispatches a worker, then runs the convergence
  gate. Honest JSON; skips (never fakes) an unreachable repo.
- `converge-inspect.sh` — the three-lens gate above.

## Guardrails (hard)

- Measure, never assert — a goal is DONE only with fresh external evidence (prod URL + health + rendered
  route + inspection verdict), never worker narration (`[[verify-against-source-of-truth]]`,
  `[[complete-saas-before-first-review]]`).
- Pause ONLY for a genuinely owner-gated action (a credential only the owner can mint — bot token, vendor
  key; or a destructive/irreversible prod-data/billing/legal call). Ship every decision-independent slice
  first; queue the gated remainder ONCE and DEFER — never loop an unsatisfiable gate
  (`[[goal-hook-unsatisfiable-terminus]]`). When a company's only remaining work is owner-gated, mark it
  `converged_pending_owner` and stop looping on it.
- Never fabricate progress, never edit the verifier, keep external writes idempotent, agent-written code
  lands on a review branch (prod merge of unvetted code stays gated).

## Reference incident (swarml.ink, 2026-12-20)

Audit found the ecosystem clogged not compute-starved: 344 blocked / 316 assigned-but-stuck / 323 >3d-stale /
only 2 running + 41 idle; `adapter_failed`/`setup_failed` execution failures + a routine spamming duplicate
"Portfolio delivery monitor and recovery" issues; chatops installed (`paperclip-plugin-discord` ready) but
unconfigured (0 registrations). Response = this doctrine: bypass the clogged adapter with the independent
fleet-worker drive, the three-lens convergence gate (`converge-inspect.sh`, proven live on bz.rocks), v12 CEO
prompt (deployed to all 10 routines), capacity-aware dispatch, and the chatops digest. Lesson = audit for
FLOW before compute; a stuck fleet is a flow defect, not a capacity one.

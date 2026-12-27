---
name: paperclip-config-completeness
description: "Use when wiring agents to Paperclip or improving a Paperclip instance — the complete feature + config surface (every element), the @paperclipai npm package family, and the improve-each checklist. Paperclip (paperclipai/paperclip, MIT) is the fleet control plane: registry/org-chart, budgets, routines, approval gates, heartbeats, adapters, MCP-access governance."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "paperclip config"
  - "paperclip adapter"
  - "paperclip budget"
  - "paperclip onboard"
  - "paperclipai"
  - "improve paperclip"
  - "control plane config"
paths: ["*"]
---

# Paperclip Config Completeness

Paperclip (`paperclipai/paperclip`, MIT) is the command/communication/control plane for the agent company — a Node server + React UI + CLI + adapter system. Agents run externally and report in; the control plane owns the registry/org-chart, task assignment, budgets, goal hierarchy, and heartbeats. Wire every agent to ALL its features; when improving an instance, cover every config element below. Companion to [[paperclip-openclaw-agentskills-synergy]]; drives [[autonomous-ceo-fleet-operations]] + [[autonomous-ceo-always-on-project-progression]].

## The @paperclipai npm family (include + consume)

- CLI: `paperclipai` (`npx paperclipai@latest onboard --yes`). Scoped family: `@paperclipai/plugin-sdk` (worker-side context + UI blocks — the stable plugin API), `@paperclipai/adapter-utils` (process spawning + env), `@paperclipai/adapter-openclaw-gateway`, `@paperclipai/ui`, `@paperclipai/plugin-e2b` + `@paperclipai/plugin-boxd` (sandbox providers), `@paperclipai/create-paperclip-plugin` (scaffold).
- Declare the family in the consuming tooling's `package.json`; build plugins/adapters against `@paperclipai/plugin-sdk`, not ad-hoc shims. Track latest per the registry at `control-plane/UPSTREAM-REPOS.json`.

## Every config element (improve each, verify each)

- **Adapters** (BYO-agent): Claude Code · Codex · Gemini CLI · OpenCode · Cursor · Hermes · Process · HTTP · OpenClaw Gateway. Launch subscription CLIs via `bin/with-subscription-cli.sh` so no `ANTHROPIC_API_KEY`/`OPENAI_API_KEY` leaks ([[agent-provider-policy]]). DeepSeek via OpenCode. Audit each adapter's model routing.
- **Org chart / roles / personas**: hire/organize agents as employees; hiring is Board-approval-gated by default. Map roles ↔ our [[agent-org-chart-registry]]; keep capability + fallback per role.
- **Budgets**: company + agent + project budgets with hard-stop auto-pause. Align to [[agent-task-cost-governance]]; the Paperclip budget is the authoritative hard-stop.
- **Goal hierarchy** (`GOAL.md`): the authoritative goal store the always-on loop sets on idle projects.
- **Approval gates / governance** (MCP-access-governance, low-trust presets, untrusted-PR review): route through [[approval-gate-routing-matrix]]; human override is always retained.
- **Decision queue** (`ask_user_questions`, human-only, wake-assignee): the async non-blocking HITL channel ([[pivot-not-idle-hold-when-gated]]).
- **Heartbeats + task watchdog + durable-continuation scheduler**: liveness + stale reconciliation; pair with the [[fleet-kill-switch]].
- **Channels/queues, announcements, activity log**: mutating actions are logged (actor/target/reason/time) — redact secrets.
- **DB**: embedded Postgres locally → external Neon in prod ([[neon-database-conservation]]). **Deploy modes / Docker**: self-host only; gate the Gateway/Control UI behind Cloudflare Access — never expose raw. **Secrets**: via `get-secret`/approved store, never adapter env plaintext ([[credential-automation]], [[fleet-secret-handling]]).
- **Agent instruction revisions + permission defaults + interaction permissions**: pin instruction revisions per run; least-privilege per agent.
- **Templates (ClipHub / company templates)**: import reusable org structures; publish ours as a template.

## Improve-each loop

- For every element: verify actual setup → use → failure → removal paths ([[feature-expansion-mandate]]). An unconfigured budget, an un-gated hire, a silent adapter, or an unlogged mutation is a gap to close. Changes to a LIVE instance are a control-plane mutation — protected effect, route via [[approval-gate-routing-matrix]]; verify against the running instance, not config alone ([[verify-against-source-of-truth]]).

## Verify

- Can every agent reach the decision queue, budgets, goal hierarchy, and heartbeat? Is each adapter launched subscription-safe? Is the live Gateway behind Access with budgets + approval gates actually enforcing? Config present ≠ enforced.

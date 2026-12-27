---
name: agent-task-cost-governance
description: "Use when dispatching or running fleet agents — every task carries a token/$ budget with mid-task checkpoints and auto-pause, aligned to Paperclip company/agent/project hard-stops. This governs AGENT execution cost, distinct from product per-request cost."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "agent cost"
  - "task budget"
  - "token budget"
  - "cost governance"
  - "budget hard-stop"
  - "auto-pause"
paths: ["*"]
---

# Agent-Task Cost Governance (FinOps for the fleet)

Every dispatched task carries an explicit cost budget; the CEO tracks spend per agent/task/model and auto-pauses before overrun. This is the AGENT-execution-cost axis — distinct from product runtime cost ([[cost-per-request-accountability]], [[scale-honesty-100x]], which stay fully in force). It is NOT the effort-caution anti-pattern: delegate volume to the cheap rail, never defer a confident idea for budget ([[effort-budget-not-a-stop-condition]]).

## The budget contract

- Each task records a token/$ ceiling + a model tier at dispatch. Mirror Paperclip's company/agent/project budgets; the authoritative hard-stop lives there (auto-pause on overrun).
- Checkpoint spend at ~50% and ~80% of the ceiling. At 80%, re-plan or narrow; never silently blow through. A paused-for-budget task is NOT idle — do not auto-restart it without clearing the stop ([[autonomous-ceo-always-on-project-progression]] guardrails).
- Route by cost: throughput-safe volume → OpenCode+DeepSeek / self-hosted; reserve frontier quota for judgment ([[agent-provider-policy]]). Scarce premium quota is a reason to DELEGATE, not to stop.

## Track + attribute

- Per-task ledger: agent, task/change id, model, tokens in/out, est. $, elapsed. Attribute to the owning Paperclip project/budget. Never log secrets or raw prompts.
- The CEO reads the ledger before dispatch (available headroom) and at each coverage cycle; record a concrete budget blocker rather than overspending silently.

## Guardrails

- Budget exhaustion = pause + escalate via the async decision queue ([[pivot-not-idle-hold-when-gated]]), never a hidden overrun or a silent drop of work.
- Honor Paperclip budget auto-pause + the fleet kill-switch ([[kill-switch-covenant]]). Report measured cost only — never fabricated estimates ([[scale-honesty-100x]]).

## Verify

- Can you state each active task's budget, spend, and headroom? Did any task exceed its ceiling without a checkpoint pause? If so, that's the defect this rule prevents.

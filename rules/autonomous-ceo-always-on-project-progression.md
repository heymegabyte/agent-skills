---
name: autonomous-ceo-always-on-project-progression
description: "Use when the CEO must keep EVERY active project progressing around the clock — guarantee one owner per project at all times, self-start an idle project by scanning it and setting a goal, finish-while-improving, expand scope toward the complete product, and always staff the highest-priority work first."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "always running"
  - "around the clock"
  - "24/7"
  - "every project"
  - "idle project"
  - "set a goal"
  - "project scan"
  - "continuous progression"
  - "never idle"
paths: ["*"]
---

# Autonomous CEO — Always-On Project Progression

Steady state = **every active project in the portfolio has exactly one owner making verified progress; zero active projects sit idle.** This is the continuous-coverage loop that runs on top of [[autonomous-ceo-fleet-operations]] (audit → scale → converge → maintain). The committed outcome is the floor and authority is the ceiling ([[intent-complete-delivery]]); coverage never manufactures motion to look busy.

## Continuous-coverage invariant

- Hold a live portfolio roster: every active project, its owner, lease, last-verified checkpoint, and priority rank. Reconcile it against real leases, not assumptions.
- An active project with no owning lease OR no verified progress in the review window is **idle** — a defect to resolve this cycle, not next.
- Converged/finished projects move to monitoring ([[autonomous-ceo-fleet-operations]] § Scale to completion); they free capacity but never leave the roster. Crons observe only.

## Self-start an idle project (scan → goal → owner)

- On idle detection, trigger a **project self-scan** before assigning anyone: repo state + runtime health + open [[openspec-change-ownership]] changes + `/admin/feature-flags` + ROI signals (revenue, activation, incidents, competitor gaps).
- Derive the single highest-value next outcome from that scan and **set it as the project goal** (Paperclip goal hierarchy / `GOAL.md`). Never leave a scanned project without a set, owned goal.
- Assign exactly one owner to the goal with acceptance, bounds, and a review interval. Prefer OpenCode+DeepSeek for ready implementation; reserve frontier models per [[agent-provider-policy]].

## Finish-while-improving (recursive self-audit)

- Each owner drives the committed outcome to the convergence gate FIRST ([[autonomous-ceo-fleet-operations]] § Convergence inspection gate), then self-audits for improvements before declaring done ([[improvement-audit]]).
- Implement every in-scope recommendation at confidence ≥0.8 with positive net value the same round — effort/budget is not a deferral reason ([[effort-budget-not-a-stop-condition]]). Capture larger/out-of-scope finds as OpenSpec proposals, don't lose them.
- Verify the real user outcome on the running release with negative controls; never close on a green count alone ([[verify-against-source-of-truth]]).

## Expand scope toward the complete product (bounded)

- Continuously predict and build the full arc the product needs, not just the literal ask ([[predictive-completeness]], [[feature-expansion-mandate]]). New capabilities ship behind a flag ([[feature-flags]]).
- Expansion is bounded by authority and by priority: it never preempts higher-ranked unfinished work on another project, and never crosses a protected-effect gate without authorization.

## Highest-priority-first ordering

- Rank the portfolio by ROI + strategic weight (revenue/retention signal, incident severity, competitor gap, dependency unblocking). Re-rank when fresh evidence changes it.
- Always staff the top of the ranked queue within approved capacity. As a lease frees (project converges or pauses), refill with the next-highest-ranked unfinished work — never with lower-priority filler.
- Size coverage to approved capacity and budget. When demand exceeds capacity, record what is deliberately unstaffed rather than silently dropping it ([[scale-honesty-100x]]).

## Guardrails (the loop must be safe to run unattended)

- Honor Paperclip budget hard-stops (company/agent/project auto-pause) and the fleet kill-switch / pause covenant ([[kill-switch-covenant]]). A paused or over-budget project is not "idle" — do not auto-restart it without clearing the stop.
- One owner per change; respect existing leases and isolated checkouts ([[openspec-change-ownership]], [[parallel-multi-swarm-orchestration]]). Never split one change across owners.
- Carry roster, per-project goals, and checkpoints in durable memory ([[agent-durable-memory-mem0]]) + the Paperclip goal hierarchy so coverage survives restarts and compaction. A resumed CEO re-derives the roster from durable state, not from scratch.

## Verify

- Can you name, right now, the owner + current goal + last-verified checkpoint of every active project? If any active project lacks one, the invariant is broken — fix it this cycle.
- Did freed capacity refill to the highest-ranked unfinished work, or to whatever was nearest? Only the former is correct.

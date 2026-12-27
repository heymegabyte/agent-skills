---
name: ceo-roi-portfolio-loop
description: "Use when the CEO picks what to build next — pull real signals (revenue, activation, incidents, competitor gaps) and rank the portfolio by ROI so the highest-value unfinished work is staffed first, instead of idea engines generating work with no signal feed."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "what to build next"
  - "portfolio priority"
  - "roi ranking"
  - "backlog priority"
  - "revenue signal"
paths: ["*"]
---

# CEO ROI → Backlog Loop

The idea engines generate candidates; this loop feeds REAL signals into "what to build next" so the CEO staffs by value, not by whatever surfaced. It supplies the priority ranking that [[autonomous-ceo-always-on-project-progression]] consumes (highest-ranked unfinished work is always staffed first).

## The signal feed (pull, don't guess)

- Weekly (or on material change) pull: Stripe revenue/MRR + churn, PostHog activation/retention, Sentry incident severity/volume, competitor moves, and dependency-unblocking value. These MCPs are already connected — this is wiring, not new infra ([[production-observability-default-on]]).
- Rank the portfolio by ROI + strategic weight. Re-rank when fresh evidence changes it. Use measured values only — never fabricated projections ([[scale-honesty-100x]]).
- Combine with the improvement audit's scored candidates ([[improvement-audit]]); the `estate-upgrade-audit` + `independent-idea-engine` skills generate the idea set, this loop prioritizes it by signal.

## Feed the coverage loop

- The ranking IS the queue for [[autonomous-ceo-always-on-project-progression]]: staff the top within capacity + budget ([[agent-task-cost-governance]]); refill freed capacity with the next-highest unfinished work, never lower-priority filler.
- A high-revenue incident or a security gap outranks a feature idea — severity/revenue weight dominates novelty. Record what is deliberately unstaffed ([[scale-honesty-100x]]).

## Guardrails

- Reading revenue/analytics signals is autonomous; ACTING on them (pricing change, outreach, refunds) is a protected effect — route through [[approval-gate-routing-matrix]]. Keep customer data within its authorized boundary.

## Verify

- Can you show the current portfolio ranking + the signals behind the top 3? Did freed capacity go to the highest-ROI unfinished work, or to whatever was nearest?

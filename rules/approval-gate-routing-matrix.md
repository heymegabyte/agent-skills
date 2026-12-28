---
name: approval-gate-routing-matrix
description: "Use before dispatching or taking any consequential action — route it through the canonical (scope × risk × spend) decision matrix to {autonomous | async-ask | hold}, and log the chosen row. Consolidates the scattered approval gates into one table the CEO consults."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "approval gate"
  - "approval matrix"
  - "risk tier"
  - "should I escalate"
  - "autonomous or ask"
paths: ["*"]
---

# Approval-Gate Routing Matrix

One canonical table the CEO (and any agent) consults before a consequential action, so the gate decision is reproducible and auditable instead of ad-hoc. It operationalizes the tiers in [[autonomous-engineering]] + the scope rules in [[autonomous-mission-policy]] / [[full-autonomy]] — this rule is the lookup, those are the definitions.

## The matrix (scope × risk × spend → action)

- **autonomous** — reversible, in-scope, within budget, no protected effect. Normal engineering, rules/docs/tests, dev builds, additive migrations, Brian-repo prod deploy (pre-authorized). JUST DO IT; log the row.
- **async-ask** — a genuine owner-only decision (a real fork evidence can't resolve, private-data consent) OR a credential the human alone holds. File it via the Paperclip decision queue (`ask_user_questions`, `human_only`, `wake_assignee`) and KEEP WORKING ([[pivot-not-idle-hold-when-gated]]). Never block the loop.
- **hold** — a protected effect without authority: destructive prod data, billing/pricing, secret rotation, real mass comms, auth/security prod change, legal/brand commitment, expensive-at-scale jobs. Pause THAT effect, finish every independent slice, surface the one missing authority once ([[goal-hook-unsatisfiable-terminus]]).
- **blocked** — illegal / destructive-without-recovery / explicitly forbidden. Refuse + explain.

## How to apply

- Classify by the MOST consequential effect across code, data, external systems, customers, and spend. A role or a working credential never upgrades the grant ([[autonomous-mission-policy]]).
- Emit a typed decision: `{ scope, risk, spend, action, reason, requiresHumanApproval }`. Log the row to the Paperclip activity log (actor, target, reason, time) — redact secrets.
- Default is autonomous; reserve async-ask/hold for the taxonomy above. "Should I proceed?" is never a valid gate — only the protected effects are ([[autonomous-engineering]]).

## Verify

- Did a consequential action get a logged matrix row? Did an async-ask go to the Paperclip queue while other work continued, rather than halting the loop?

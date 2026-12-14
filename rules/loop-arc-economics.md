---
last_reviewed: 2026-06-29
superseded_by: null
priority: 2
pack: core
triggers:
  - "loop arc"
  - "/loop"
  - "cron arc"
  - "how much did the arc cost"
  - "arc economics"
  - "token cost"
  - "when to start arc"
  - "when to stop arc"
paths:
  - ".claude/**"
  - "rules/**"
---

# Loop Arc Economics

Measured reference data from the 10-iteration doctrine saturation arc (2026-06-18).
Use this to calibrate future arcs, set realistic budgets, and know when to stop.

## Reference arc: 30-30-true-saturated

- Iterations: 10
- Total tasks completed: 36
- Total files produced: ~190 (rules, skills, utils, type definitions)
- Doctrine coverage: 30/30 principles PRESENT at close
- Wall-clock: ~70 min per 4-agent iteration batch × 10 = ~12 hours total (spread across 2 sessions)
- Compare today’s anchors using `python3 bin/audit-doctrine.py --milestone=30-30-true-saturated --gate`.

## Token economics

| Unit                              | Approximate value             | Notes                                          |
|-----------------------------------|-------------------------------|------------------------------------------------|
| Tokens per agent per iteration    | ~70K Sonnet tokens            | Complex write agents; research agents lower    |
| Agents per iteration              | 4 (parallel)                  | Architect + 3 specialist writers               |
| Tokens per iteration              | ~280K                         | 4 × 70K                                        |
| Total arc tokens                  | ~2.8M Sonnet tokens           | 280K × 10 iterations                           |
| Brian's typical daily usage      | ~500K                         | Baseline from prior session patterns           |
| Arc vs. daily ratio               | ~5.6× daily baseline          | Concentrated spend; arc is a deliberate spike  |

Opus was disabled for this arc (quota). Sonnet 4.6 at high effort was the primary model.
Measure tokens by model and task. The historical run cannot predict another model’s iteration count.

## Saturation curve (marginal value by iteration)

| Iteration range | Files per iteration | Typical yield                                      |
|-----------------|---------------------|----------------------------------------------------|
| 1–3             | 5–8                 | High-value foundational rules, new skill scaffolds |
| 4–6             | 3–5                 | Gap-filling, cross-links, type utils               |
| 7–8             | 2–4                 | Edge-case handling, test coverage, polish          |
| 9–10            | 1–3                 | Incremental refinement, audit-doc finalization     |

By iteration 9 each file refined an existing concept rather than adding a capability —
genuine saturation, not waste.

## When to START a new arc

All three conditions must hold:

1. **Doctrine gap detected** — `python3 bin/audit-doctrine.py --gate` fires LOST/DEGRADED for ≥2 principles
   OR a new capability domain (e.g., new payment provider, new test framework) has zero
   covering rules.
2. **Contiguous work block available** — ≥3 hours of uninterrupted session available.
   Arcs interrupted mid-iteration produce partial files that need cleanup next session.
3. **Not already in a deploy cycle** — arcs are planning/infrastructure work. Never run
   one concurrently with an active prod deploy or incident response.

Optional trigger: "always find 50 more things" (`brian-preferences`) — if Brian
self-assessment is that a surface feels thin, that intuition is sufficient to start.

## When to stop an arc

- Compare the requested outcomes with fresh execution evidence. Resolve actionable gaps before closing.
- If two rounds reveal no further useful change, run `python3 bin/audit-doctrine.py --gate` and verify the actual deliverables separately.
- Save the current state and continue when context runs low. Honor an explicit stop immediately.

## Cost-benefit heuristic

Estimate saved work from measured repeated tasks. Ten avoided 280K-token runs equal the historical 2.8M-token estimate.
Report operating cost using actual usage records. Provider pricing, cached inputs and execution time vary.

## Standing cron on a CONVERGED surface — verify the tail, then HOLD (don't manufacture)
<!-- grow-ok: adds the recurring-cron-on-a-converged-surface discipline (the inverse of arc-start) + the projectsites 846-880 reference arc; a genuine gap this rule lacked, not churn -->

A recurring cron that fires a *converged* surface is the inverse of starting an arc: the danger is
**manufacturing churn to look productive**, which degrades a mature artifact (`[[monitor-orchestration]]`
healthy-iteration #4). Two disciplines, in order:

1. **A convergence DECLARATION is not final — verify the small-gate TAIL before holding.** After an
   audit declares a surface converged, real small-gate slices often REMAIN that the audit didn't
   enumerate (a drift, a missing regression-lock, a built-but-unwired orphan, an icon/label bug). Keep
   finding + shipping those genuine slices — ONE verified slice per fire — until the tail is honestly dry.
   "Converged" ≠ "nothing left"; it means "no FEATURE-sized slice left," not "no slice."
2. **Once the tail IS drained, HOLD honestly — the cron is an OPERATOR problem, not a prompt to invent work.**
   A standing cron on a drained surface keeps firing; the correct output is a convergence-verify fire
   (fresh evidence from a NEW angle each time — liveness, then standards, then live-data reconcile) + a
   SHARP surfacing of the specific operator unblock (retire the subsumed cron · run
   the gated fan-out · supply the vendor secret). Never fabricate a cosmetic change; a no-product-change
   fire is CORRECT here.

Distinguish the two with evidence, not feel: re-scan the arc (standards, orphans, drift, test gaps) from an
angle you have not checked; if that scan is clean, you are in state 2 (hold), not state 1 (keep shipping).

**Reference arc (projectsites.dev, fires 846-880):** fire-846 declared the inline frontier converged — yet
fires **861-865** still shipped FIVE genuine small-gate slices the audit missed (an MCP 10th tool · a
de-scoped-KV demo removal · a `connection` type + a real `iconForKind('durable_object')`→cloud-glyph bug · an
R2-invariant partway/concurrent regression-lock · a client↔worker secret-parity guard), and **879-880** added
two more (a routing-decision lock + a diff-stat "not-reversed" lock). fires **866-878** then held or
live-verified (§2/§3/§4 against the real site) with NO product change, each SHARPLY surfacing the one operator
unblock (retire the subsumed crons). That is the full cycle: ship the tail, then hold + surface — never
manufacture. Cross-links `[[monitor-orchestration]]` §healthy-iteration, `[[verify-against-source-of-truth]]`,
`[[split-work-into-ledger]]`.

## Post-arc checklist

Run these AFTER every arc closes:

1. Save the audit JSON with the exact source revision and results of the relevant product checks.
2. Review missing and degraded anchors. Record intentional migrations in the source map and tests.
3. Preserve dated snapshots. Record new milestones separately after review.
4. Summarize lessons and update the reference data only when evidence changes.

## See also

- `[[loop-driven-development]]` — the `/loop` arc mechanics and iteration structure
- `[[brian-preferences]]` — "always find 50 more things" creative doctrine
- `[[principle-stability-monitoring]]` — offline document audit
- `[[post-arc-retrospective]]` — synthesis skill run at arc close
- `[[monitor-orchestration]]` — parallel agent orchestration inside each iteration

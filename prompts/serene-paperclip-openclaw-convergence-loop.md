# Review Paperclip and OpenClaw convergence

Run from a checkout containing the read-only controller and its bundled historical index.
Older installations can execute maintenance on invocation. Verify the checkout first.

## Read the history

- Run `node control-plane/fleet-control.ts converge --history`. Bare `converge` produces the same report.
- Locate each original idea in Git with the returned revision, source and inclusive line range.
- Treat all 31 rounds as historical. Neither archived scores nor previous roster sizes prove current conditions.

## Audit current conditions

- Use authorized read-only observations of Paperclip issue delivery, agent status and outstanding failures.
- Compare OpenClaw workspace mappings, router availability and registered skill locations with the intended installation.
- Check telemetry delivery separately from synthetic tests. Verify retention and recovery requirements with the data owner.
- Record a unique audit ID for each observation set. Keep sensitive material out of inputs and reports.

## Score one round

Run `node control-plane/fleet-control.ts converge --input round.json` or
`node bin/serene-convergence-loop.ts --input round.json`. Both only score proposals.

- Supply a UTF-8 JSON object with a nonempty string `audit` and exactly 15 `ideas`. Every array position must contain its own idea. Avoid padding an incomplete audit.
- Each idea needs a unique positive integer `id`, a unique `title` and an observed `before` value as text.
- Include the four numeric fields below. Scores start at zero and accept up to two decimal places.
- Reject malformed proposals as a batch. A successful CLI exit means the report was produced.

| Field | Maximum | Basis |
| --- | ---: | --- |
| certainty | 3 | Reproducible source or observation |
| prevention | 3 | Recurrence prevented without background churn |
| safety | 2 | Reversible, bounded and safe for existing data |
| impact | 2 | Measurable benefit |

## Verify owner decisions

- Compare each total with 8 before rounding. Hold lower scores, even when the group average is high.
- An authorized integration calls `executeSereneConvergenceLoop(owner, limit)` with a positive round budget.
- The owner supplies async `audit(round)`, `authorize(idea)`, `apply(idea)` and `verify(idea)` methods.
- Authorize each change against fresh state. Make retries idempotent and retain a durable record of partial work.
- Verify through independent readback. Return matching `audit` and `id`, boolean `passed` and changed `after` text.
- The owner establishes evidence quality. A changed string alone cannot prove the intended outcome.
- On a thrown error, reconcile prior changes before retrying. Budget exhaustion means incomplete work.
- Stop after two consecutive distinct audits with no qualifying proposals.

Follow the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md) across independent changes.

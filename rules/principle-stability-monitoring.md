---
name: principle-stability-monitoring
priority: 2
pack: core
triggers:
  - "audit-doctrine"
  - "doctrine baseline"
  - "principle drift"
  - "milestone"
  - "--gate"
  - "CI doctrine"
paths:
  - ".github/workflows/**"
  - "rules/**"
last_reviewed: 2026-06-28
superseded_by: null
---

# Principle Stability Monitoring

Tracks doctrine surface against a known-good milestone snapshot. Lost principles are
P1 blockers; gained principles are P3 notifications. Prevents silent rule decay across
merges and loop arcs.

## Why this exists

Without a CI gate comparing the current surface to a committed `/audit-doctrine` JSON
baseline, principles silently disappear — a deleted rule file, a lost section, a squashed
bullet. This gate makes that decay observable and merge-blocking.

## Gate for every main revision and PR

```bash
/audit-doctrine --milestone=30-30-true-saturated --gate
```

- `--milestone=<label>` identifies the snapshot stored in `rules/audit-baselines/<label>-<date>.json`
- `--gate` exits non-zero if any PRESENT→MISSING transitions are detected
- The gate is additive: new MISSING→PRESENT (gained principles) are logged but do not block

### Severity table

| Transition       | Label      | PR action         | Alert channel              |
|------------------|------------|-------------------|----------------------------|
| PRESENT→MISSING  | LOST       | P1 — block merge  | `principles-incident-log`  |
| PARTIAL→PRESENT  | PROMOTED   | P3 — allow merge  | audit summary comment      |
| MISSING→PRESENT  | GAINED     | P3 — allow merge  | audit summary comment      |
| PRESENT→PARTIAL  | DEGRADED   | P2 — warn + allow | `principles-incident-log`  |
| unchanged        | STABLE     | pass silently     | —                          |

## Baseline update protocol

1. Make the intentional rule change and select a new milestone label.
2. Run `/audit-doctrine --milestone=<label> --save` in the approved harness. Verify the dated snapshot, label and transitions.
3. Update the reviewed milestone reference. Commit the new baseline, reference and intentional rule change together.
4. Verify the committed snapshot and rerun the gate. A missing or stale baseline blocks verification.

## Run the doctrine gate

Before integration run the audit command above in the approved subscription harness locally or on an independent runner. Select the reviewed milestone and compare it with the committed snapshot. Keep the exit result and a redacted copy of `rules/audit-baselines/_last-diff.json` against the exact candidate, even if the audit fails. Missing audit evidence blocks integration. Follow the [manual-only Actions policy](github-actions-manual-only.md).

## Baseline reference

The `30-30-true-saturated` milestone is stored at [the dated snapshot](audit-baselines/30-30-true-saturated-2026-06-18.json). Its 30 principles were PRESENT. Verify the selected milestone against the current committed baseline before each run.

## Principles incident log

When an audit reports a LOST or DEGRADED transition, create an entry in
`rules/audit-baselines/_incident-log.ndjson`:

```jsonc
{
  "ts": "2026-06-18T12:00:00Z",
  "milestone": "30-30-true-saturated",
  "principle": "zod-everywhere",
  "transition": "PRESENT→MISSING",
  "pr": 1712,
  "resolution": "restored in commit abc1234",
  "resolved_at": "2026-06-18T14:00:00Z"
}
```

One NDJSON line per incident; append-only, never delete lines — the source-of-truth for
doctrine-decay metrics.

## Routing rule — when to touch the baseline

| Scenario                                         | Action                                        |
|--------------------------------------------------|-----------------------------------------------|
| New rule file adds a principle                   | Re-run `/audit-doctrine --milestone=<new>` next arc |
| Rule file intentionally deleted                  | Update baseline + milestone ref SAME commit   |
| CI gate fires on a false positive                | Investigate first; update ONLY if intentional |
| Loop arc completes (see `loop-arc-economics`)    | Run `/audit-doctrine --save` as final step    |

## See also

- `[[audit-doctrine]]` — the audit skill that produces baselines and diffs
- `[[conditional-ci-gates]]` — broader CI gate framework
- `[[drift-detection]]` — rule for catching doctrine drift in-turn
- `[[principles-incident-log]]` — incident append protocol
- `[[loop-arc-economics]]` — when to trigger a new audit after an arc

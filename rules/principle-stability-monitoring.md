---
name: principle-stability-monitoring
priority: 2
pack: core
triggers:
  - "audit-doctrine"
  - "doctrine baseline"
  - "principle drift"
  - "doctrine milestone"
  - "CI doctrine"
paths:
  - ".github/workflows/**"
  - "rules/**"
last_reviewed: 2026-06-28
superseded_by: null
---

# Principle stability monitoring

Run this from the agent-skills checkout or unpacked npm distribution.

```bash
python3 bin/audit-doctrine.py --gate
```

## Read the report

- The default milestone is `arc-2026-06-18-end`. Its 37 entries comprise the 30 checklist items and seven observed additions.
- Choose `--milestone=30-30-saturated` to compare the original 29 present items and one gap. Working backwards should appear as gained.
- Choose `--milestone=30-30-true-saturated` to compare the later 30-item checklist.
- Check the source path, anchor, current SHA-256 and transition for each ID. A shared file can produce different results for two principles.
- A match proves the passage was found. Verify meaning, examples, current implementation and user outcomes independently.

## Exit status

- 0 means a report was produced. With `--gate`, no previously present passage was lost or degraded.
- 1 means the gate found a loss or degradation. Missing files and links replacing regular files count as missing. Changed wording may require review.
- 2 means usage or input failure, including a changed or missing dated snapshot. Treat this as an incomplete check.
- Without `--gate`, inspect the JSON transitions directly. Save stdout with the source revision and preserve the process status.

## Review a transition

- **LOST** means the mapped document is absent or has no readable content. Restore the guidance or verify an intentional move.
- **DEGRADED** means the document remains but its passage is unconfirmed. Review wording and current behavior before changing the anchor.
- **GAINED** means previously missing evidence now resolves. **STABLE** means the recorded status persists.
- Record the ID, revision, transition and evidence in the change record. Do not store credentials or customer content.
- Recheck the affected user journey before integration. Follow the [manual-only Actions policy](github-actions-manual-only.md).

## Keep milestones reproducible

The [first checklist](audit-baselines/30-30-saturated-2026-06-18.json),
[completed checklist](audit-baselines/30-30-true-saturated-2026-06-18.json) and
[end-of-arc snapshot](audit-baselines/arc-2026-06-18-end-2026-06-18.json) are historical inputs.

- Keep these bytes unchanged. The retired slash command and its save flag are unavailable.
- For an intentional migration, update the successor path or anchor in [the audit](../bin/audit-doctrine.py) alongside the new source and a regression test.
- For a new milestone, review its IDs, dated filename, counts, predecessor and provenance. Add a separate digest and test before promoting it.
- Run `python3 tests/doctrine-continuity.test.py` from source. The fixtures exercise missing files, modified evidence, prior gaps and invalid snapshots.

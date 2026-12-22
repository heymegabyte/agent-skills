---
last_reviewed: 2026-06-29
superseded_by: null
name: "audit-arc-maturity-ladder"
priority: 3
pack: "core"
triggers:
  - "detector"
  - "audit script"
  - "soft gate"
  - "hard gate"
---

# Audit Arc Maturity Ladder

Use this sequence to move a recurring, demonstrable failure from manual discovery to reliable local enforcement.

## The 6 steps

1. **Detect** — record the defect, affected inputs and expected result. After three independent occurrences, consider a detector. Act sooner for material risks.
2. **Surface** — publish an advisory with file, cause, evidence and remediation. Keep scan errors separate from a clean result.
3. **Migrate** — inspect each affected caller. Correct the underlying issue, preserve historical records and check behavior before and after.
4. **Codify** — document the failure mode and any justified exceptions under [lint doctrine](lint-doctrine.md).
5. **Promote** — require reproducible detection, a stable baseline and a designated owner before making the check blocking.
6. **Regression protection** — exercise the actual release command against known passing and failing fixtures.

## When each step applies

- Keep inherently volatile checks such as pricing or external availability advisory. Recheck material facts when making a decision.
- For ordinary promotion, require zero unresolved hits and a stable history across at least 90 days or 15 verified passes.
- Test known failures, near misses, malformed data, empty input, missing dependencies and inaccessible files. Avoid blanket exclusions.
- Record the source revision and tested files. Repeated execution on one unchanged fixture cannot establish broad reliability.
- Mirror an established blocking check early only after demonstrating equivalent scope, tool versions, failure behavior and stable results.

## Local verification

- Check the current commands in `bin/lint-all.sh` and run `npm run lint`. Verify exit status, structured output and human-readable diagnostics.
- Inspect the active hook path and local configuration before claiming automatic enforcement. A checked-in script does not prove a hook is installed.
- Prove the check works independently of hooks. Revert a faulty promotion to advisory while retaining evidence and a scoped correction.

- Follow [manual-only policy](github-actions-manual-only.md). Keep GitHub Actions disabled by default. An external run is never a prerequisite for local validation.

## Historical examples

- Earlier passes promoted documentation counts and skill submodule checks. Look up the active gate by name and verify its current implementation.
- Treat prior pass counts and CI incidents as historical evidence. Verify the current command and a failing control before claiming coverage.

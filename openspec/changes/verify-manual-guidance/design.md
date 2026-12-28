# Verify current manual guidance

The previous check required retired snapshot paths and fixture flags. Preserve its independent execution and review requirements.

## Section research

### openspec/changes/reserve-actions-for-manual-parallel-commands/verify.mjs

- Lines 1–16. Keep the existing runner and manual workflow policy checks. [manual](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow), [assert](https://nodejs.org/api/assert.html), [fs](https://nodejs.org/api/fs.html).
- Lines 17–37. Check explicit snapshot verification, saved evidence, fixture isolation and manual execution. [snapshots](https://playwright.dev/docs/test-snapshots), [runner](https://playwright.dev/docs/test-cli), [manual](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- Lines 38–43. Enforce all 19 existing guidance checks and preserve negative assertions. [assert](https://nodejs.org/api/assert.html), [manual](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).

### openspec/changes/verify-manual-guidance/verify.mjs

- Lines 1–26. Run isolated copies with four required terms independently removed. Verify expected failures and clean up. [fs](https://nodejs.org/api/fs.html), [child](https://nodejs.org/api/child_process.html), [assert](https://nodejs.org/api/assert.html).

## External boundary

The verifier checks text contracts. It neither runs a workflow nor demonstrates provider availability.

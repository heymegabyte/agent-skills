# Documentation and learning delivery contract

For behavioral changes, plan documentation and learning together. The worker brief carries each responsibility's applicability, targets and acceptance criteria across handoff.

## Plan the work

- Inspect the effective plan from `bin/documentation-learning-responsibilities.ts`. Review the path-based default and any explicit behavioral override against the actual change.
- Identify canonical guidance and examples affected by the behavior. Check for stale instructions that must be removed.
- Use `bin/scoped-learning-router.ts` to distinguish reusable procedures, project facts and preferences. Keep corrections within their original scope and exclude private context and secrets.

## Match the assignment

- Save the dispatch ID, worker ID and attempt from the assignment. A retry keeps the dispatch ID and increments the attempt, even if the worker is unchanged.
- Send the original assignment's `attempt` to `completeTaskDispatch`. Only the first attempt accepts an omitted number. Never relabel a delayed receipt with a newer attempt.
- Resume at or after all persisted worker heartbeats, completion times and writer events. Check the clock when the coordinator rejects an early resume. Preserve the saved state.

## Verify completion

- For each required kind, use `issueConcurrentResponsibilityReceipt` with targets, evidence IDs, rationale, obsolete guidance removed, recording time and the full 40-character lowercase Git revision.
- Use `updated` for a verified change. For `verified-no-change`, identify what was checked, explain why it stays current and leave the removal list empty.
- A missing or `blocked` required receipt keeps work open. Preserve the blocker, evidence and next authorized action for the next worker.
- Use `verifyConcurrentResponsibilityReceipts` to check status, calendar time, digest and one record per required kind. Match explicit targets as sets and replace generic planning labels with concrete destinations.
- Pass the resolved records to `completeTaskDispatch` in `responsibilityReceipts`, keyed by the documentation and learning references. Digest references must identify the supplied payloads.
- Keep the underlying records in the evidence store. Checkpoints retain references. Verify the source revision, task ownership and underlying evidence independently before dispatch completion.
- Recheck examples after a revision change. A matching digest alone cannot establish that the referenced files exist or the reported action succeeded.

## Executable checks

Run from a full checkout with the repository's Node version and dependencies installed.

```sh
node --experimental-strip-types --test tests/documentation-learning-responsibilities.test.ts tests/scoped-learning-router.test.ts tests/exact-resume.test.ts
```

- Require a successful exit. The fixtures check worker responsibilities, missing and blocked receipts, explicit no-change results and scoped learning corrections.
- Verify actual documentation and stored learning separately for the delivered revision. The fixture run covers the contract only.

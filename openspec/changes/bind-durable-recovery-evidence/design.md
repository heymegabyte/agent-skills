# Recovery and Git delivery evidence

The previous command resolved HEAD at execution time. In the disposable remote test a later
commit reached main before readback reported the mismatch. A normal push now names the
verified commit. A final check also catches changes to HEAD, the destination and remote tip.
A concurrent update can still race observation. Git enforces its normal fast-forward rule.
There is no force option or claim of an atomic comparison against the earlier observation.

## Caller changes

- Regenerate saved plans. Use a configured remote with one matching fetch and push URL.
  Plans include a destination digest. This detects drift and provides no caller authentication.
- Use a clean worktree and a nonempty ordered list of locally available commits.
  A conflict aborts the whole cherry-pick sequence. Inspect the worktree after a recovery error.
- Supply the tested commit in `ci.commit` along with success. The caller owns CI provenance.
  Controlled comparison validates the repository's 40-character ID format, without querying a server.
- Replay controlled fixtures in their declared order. They exercise local mechanics.
  The in-memory dispatch example alone cannot establish persistence across process restarts.
- On checkpoint recovery, provide one brief per task. The coordinator supplies the central owner.
  Empty receipt placeholders fail structural checks. Content still requires independent verification.

## Section review

### bin/git-reconciliation.ts

- Lines 1–6. Keep Git subprocesses separate from shell parsing. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 7–17. Report preflight and publication blockers separately. [git-scm.com](https://git-scm.com/docs/git-push).
- Lines 18–26. Keep affected paths and tested identity in the receipt. [git-scm.com](https://git-scm.com/docs/git-diff).
- Lines 27–35. Preserve raw bytes for path lists and inspect process status. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 36–39. Retain the existing SHA-1 repository contract and exclude null object IDs. [git-scm.com](https://git-scm.com/docs/hash-function-transition).
- Lines 40–46. Require an ordinary configured remote name and valid branch ref. [git-scm.com](https://git-scm.com/docs/git-check-ref-format).
- Lines 47–56. Check the exact advertised ref even if a pattern matches a suffix. [git-scm.com](https://git-scm.com/docs/git-ls-remote).
- Lines 57–69. Invalidate checks on each affected path. [git-scm.com](https://git-scm.com/docs/git-diff-tree).
- Lines 70–78. Fetch the full branch name and compare the fetched commit to readback. [git-scm.com](https://git-scm.com/docs/git-fetch).
- Lines 79–86. Allocate a clean detached worktree without altering the edit checkout. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 87–94. Validate the current base and every commit before replay. [git-scm.com](https://git-scm.com/docs/git-cat-file).
- Lines 95–100. Inspect worktree-specific sequencer paths before starting. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 101–109. Replay as one sequence and verify the recovered base on conflict. [git-scm.com](https://git-scm.com/docs/git-cherry-pick).
- Lines 110–114. Preserve newline paths and both sides of a rename. [git-scm.com](https://git-scm.com/docs/git-diff).
- Lines 115–125. Verify the worker bundle against the coordinator base. [git-scm.com](https://git-scm.com/docs/git-bundle).
- Lines 126–132. Require the base to be an ancestor of the advertised head. [git-scm.com](https://git-scm.com/docs/git-merge-base).
- Lines 133–142. Walk each parent in reverse presentation order and reject merges. [git-scm.com](https://git-scm.com/docs/git-rev-list).
- Lines 143–153. Check every changed path against worker ownership. [git-scm.com](https://git-scm.com/docs/git-diff).
- Lines 154–160. Return a verified isolated checkout. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 161–168. Limit planned delivery to a single consistent destination. [git-scm.com](https://git-scm.com/docs/git-remote).
- Lines 169–175. Check untracked files and tracked changes before publication. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 176–180. Pin the source object and disable automatic tag following. [git-scm.com](https://git-scm.com/docs/git-push).
- Lines 181–188. Recompute destination identity and rebuild arguments before execution. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 189–194. Compare the observed branch to the tested commit after publication. [git-scm.com](https://git-scm.com/docs/git-ls-remote).
- Lines 195–199. Route one-shot calls through the same validation. [git-scm.com](https://git-scm.com/docs/git-push).
- Lines 200–206. Require a matching commit on supplied CI success. [docs.github.com](https://docs.github.com/en/rest/commits/statuses).
- Lines 207–212. Reject missing or malformed commit identifiers before comparing values. [git-scm.com](https://git-scm.com/docs/gitrevisions).

### tests/git-reconciliation.test.ts

- Lines 1–9. Use test cleanup hooks for repository fixtures. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 10–15. Make subprocess failure visible to assertions. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 16–22. Create distinct local commits for observed states. [git-scm.com](https://git-scm.com/docs/git-commit).
- Lines 23–38. Use independent clones of a disposable bare repository. [git-scm.com](https://git-scm.com/docs/git-clone).
- Lines 39–66. Verify preservation of unrelated edits and exact commit publication. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 67–84. Exercise a competing update before planning. [git-scm.com](https://git-scm.com/docs/git-ls-remote).
- Lines 85–101. Check restoration after the second replayed commit conflicts. [git-scm.com](https://git-scm.com/docs/git-cherry-pick).
- Lines 102–107. Retain the narrow check selection contract. [git-scm.com](https://git-scm.com/docs/git-diff).
- Lines 108–124. Distinguish matching, missing and stale CI identity. [docs.github.com](https://docs.github.com/en/rest/checks/runs).
- Lines 125–152. Reject out-of-scope bundle paths while preserving the original checkout. [git-scm.com](https://git-scm.com/docs/gitformat-bundle).
- Lines 153–171. Move HEAD and supply altered arguments before execution. [git-scm.com](https://git-scm.com/docs/git-checkout).
- Lines 172–184. Redirect origin to an equal-tip clone and recheck remote movement. [git-scm.com](https://git-scm.com/docs/git-remote).
- Lines 185–192. Compare malformed and valid controlled identities. [git-scm.com](https://git-scm.com/docs/gitrevisions).
- Lines 193–209. Exercise batch preflight and newline-containing rename paths. [git-scm.com](https://git-scm.com/docs/git-mv).

### bin/orchestration-run-state.ts

- Lines 333–350. Persist unique covered trigger IDs with the checkpoint. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 351–364. Keep equivalent trigger suppression scoped to observed evidence. [docs.github.com](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).
- Lines 365–375. Reject blank trigger identity and invalid recursion depth before admission. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/trim).
- Lines 620–627. Reuse a controlled dispatch only for the same identity. [docs.aws.amazon.com](https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-idempotency.html).
- Lines 628–637. Separate restored leases and in-flight work from new launches. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/redrive-executions.html).
- Lines 715–744. Require current checkpoint context before resume. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/redrive-executions.html).
- Lines 745–754. Distinguish active and recoverable leases at the resume instant. [kubernetes.io](https://kubernetes.io/docs/concepts/architecture/leases/).
- Lines 755–760. Reject duplicate task briefs before a later entry can replace an earlier one. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 761–789. Separate completed, running, stalled and blocked work. [kubernetes.io](https://kubernetes.io/docs/concepts/workloads/controllers/job/).
- Lines 790–806. Dispatch ready briefs with coordinator ownership and report each outcome. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/redrive-executions.html).
- Lines 807–820. Require disjoint dispatch partitions with canonical nonempty IDs. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 915–929. Check phase order before issuing transition receipts. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/concepts-error-handling.html).
- Lines 930–943. Materialize sparse arrays before validating every submitted evidence item. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every).
- Lines 944–956. Narrow disposition, provider family and fallback responsibility fields. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 957–969. Keep conference and assignment checks distinct from artifact presence. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 970–980. Validate execution and review lists before accepting completion. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).

### fixtures/orchestration/operational-contract/durability-scenarios.json

- Lines 1–3. Version the ordered scenario list. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–13. Keep the same task digest on duplicate dispatch. [docs.aws.amazon.com](https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-idempotency.html).
- Lines 14–23. Use two claimants on one repository and instant. [kubernetes.io](https://kubernetes.io/docs/concepts/architecture/leases/).
- Lines 24–37. Keep completed, ready and blocked identities separate. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/redrive-executions.html).
- Lines 38–47. Exercise a covered trigger at a valid depth. [docs.github.com](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).
- Lines 48–62. Keep publication unresolved until a version is observed. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-view).
- Lines 63–72. Hold local evidence constant while varying the remote tip. [git-scm.com](https://git-scm.com/docs/git-ls-remote).
- Lines 73–99. Start with a winning candidate and observe two subsequent empty refreshes. [nodejs.org](https://nodejs.org/api/test.html).

### tests/orchestration-durability.red.test.ts

- Lines 1–8. Run typed tests through Node with direct module imports. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 9–16. Constrain score domains and commit syntax. [zod.dev](https://zod.dev/api).
- Lines 17–20. Preserve inferred input and output types in the scenario constructor. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/generics.html).
- Lines 21–46. Bind each operation and expected result in a strict seven-entry tuple. [zod.dev](https://zod.dev/api).
- Lines 47–50. Resolve the fixture relative to the module. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 51–59. Reject missing, repeated, extra and misbound cases. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 60–67. Assert launch order and repeat disposition. [docs.aws.amazon.com](https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-idempotency.html).
- Lines 68–75. Check both sides of the collision receipt. [kubernetes.io](https://kubernetes.io/docs/concepts/architecture/leases/).
- Lines 76–79. Compare all three resume outcomes. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 80–84. Show that an unrelated trigger can proceed. [docs.github.com](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).
- Lines 85–88. Keep absent package versions resumable. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-view).
- Lines 89–92. Compare the full mismatch response. [git-scm.com](https://git-scm.com/docs/git-ls-remote).
- Lines 93–102. Consume the actual candidate lists and count refresh callbacks. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 103–109. Include holes and repeated IDs in negative controls. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every).
- Lines 110–126. Exercise actual checkpoint resume with conflicting ownership and duplicate briefs. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/redrive-executions.html).
- Lines 127–137. Prove placeholder receipts and invalid depths fail. [nodejs.org](https://nodejs.org/api/assert.html).

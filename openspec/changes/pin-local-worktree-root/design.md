# Preserve local worker identity

- A blank root selected the current directory. A different directory at the approved pathname accepted a lease. A symlink to the renamed original allowed a later callback.
- Resolve configured aliases once, retaining the canonical path and bigint device and inode identifiers. Check all three inside the capacity reservation and on scheduler access.
- Keep direct string callers compatible. The local adapter passes a synchronous resolver so revision and capacity checks happen before the final identity comparison.
- This detects changes between operations. Path checks cannot make concurrent filesystem mutations atomic. Host ownership and permissions remain necessary. Inode reuse is possible.
- A fixture with a replacement commit returned the original revision but different instructions. Disable replacement lookup during allocation, ancestry validation and initial status checks.
- This policy covers Git operations in the allocator. It does not change arbitrary commands run later by hosts or alter repository replacement metadata.

## Verification

- Five regression cases exercise blank and invalid roots, replacement, alias removal and redirection, lock release, and original Git content. All 86 tests in the four relevant suites passed.
- A temporary repository rejected six invalid limits, shared one slot between linked and main checkouts and allowed allocation after removal. The budget implementation needed no change.
- Providers were exercised through test fixtures. No external provider was invoked by the worker fixtures.

## Section review

### bin/local-pipeline-adapters.ts

- Lines 1–17. Keep types erased and executable imports explicit. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/modules.html).
- Lines 18–22. Derive options from the implementation signatures. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/utility-types.html).
- Lines 23–31. Reject blank paths before canonicalization and retain full precision. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 32–44. Keep missing and non-directory failures distinguishable. [nodejs.org](https://nodejs.org/api/errors.html).
- Lines 45–54. Check both filesystem identity and canonical location. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 55–73. Reserve checkout and worker allocation for local composition. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/utility-types.html).
- Lines 74–79. Bind the configured Codex executable to this checkout. [developers.openai.com](https://developers.openai.com/codex/cli/reference/).
- Lines 80–82. Keep schema and review deadline on the separate Claude review invocation. [code.claude.com](https://code.claude.com/docs/en/cli-reference).
- Lines 83–89. Route other families only through an explicit launcher. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 90–94. Retain the independent research adapter and host assignment. [developers.openai.com](https://developers.openai.com/codex/cli/reference/).
- Lines 95–102. Keep planning separate from approval and materialization. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/modules.html).
- Lines 103–106. Evaluate the root on each scheduler read. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/get).
- Lines 107–108. Retain explicit host recovery and integration hooks. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing).
- Lines 109–113. Pass the resolver into allocation after requiring a frozen revision. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 114–122. Prefix additional host context and preserve the source evidence. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/fromEntries).
- Lines 123–127. Keep improvement review optional and its provider bound locally. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/utility-types.html).

### bin/local-development-worktree.ts

- Lines 1–11. Allow a guarded resolver alongside existing path callers. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 12–14. Ignore Git replacements for every allocator command. [git-scm.com](https://git-scm.com/docs/git-replace).
- Lines 15–22. Require a complete commit identifier. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 23–37. Select a revision containing the base and every prerequisite. [git-scm.com](https://git-scm.com/docs/git-merge-base).
- Lines 38–50. Resolve within the reservation and retain nonempty failure evidence. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 51–57. Check initial HEAD and clean status. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 58–70. Bind reuse evidence to the accepted commit. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 71–81. Read literal paths from original objects. [git-scm.com](https://git-scm.com/docs/git-replace).
- Lines 82–89. Restrict excerpts to regular file modes at exact paths. [git-scm.com](https://git-scm.com/docs/git-ls-tree).
- Lines 90–100. Bound blob reads and reject invalid text. [git-scm.com](https://git-scm.com/docs/git-cat-file).
- Lines 101–112. Decode zero-delimited status without lossy substitution. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 113–117. Combine committed and working paths without rename inference. [git-scm.com](https://git-scm.com/docs/git-diff).
- Lines 118–135. Compare paths before staging and keep literal pathspecs. [git-scm.com](https://git-scm.com/docs/git-add).
- Lines 136–146. Recheck the snapshot after staging and commit. [git-scm.com](https://git-scm.com/docs/git-commit).
- Lines 147–157. Preserve the rejected revision when whitespace validation fails. [git-scm.com](https://git-scm.com/docs/git-diff).

### bin/repository-worktree-budget.ts

- Lines 1–6. Use argument vectors for repository queries. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 7–11. Keep the positive safe integer bound. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 12–14. Share the common Git directory across checkouts. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 15–20. Reserve capacity with exclusive directory creation. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 21–26. Count linked entries in the porcelain listing. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 27–31. Release the reservation on both return and throw. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).

### tests/evidence-gated-orchestrator.test.ts

- Lines 1108–1134. Use an isolated Git repository and record actual callback paths. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 1135–1144. Check malformed roots before worker setup. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 1145–1154. Reject a different directory without writing a lease. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1155–1176. Verify aliases, redirection and restoration against a real worktree. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1177–1189. Assert lock ownership and cleanup on rejection. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 1190–1200. Verify replacement metadata is effective in the control and ignored by allocation. [git-scm.com](https://git-scm.com/docs/git-replace).

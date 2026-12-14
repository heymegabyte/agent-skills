# Planner and Git evidence

## Decision

Use synthetic architect responses and real disposable Git repositories. The adapters launch Git themselves, so temporarily isolate inherited Git settings for each test and restore them afterward. The suite runs serially within its test file.

## Verification

The original suite accepted six independent mutations. The revised suite rejected each one in a disposable copy. The controls removed session checks, replaced artifact content, allowed duplicate paths, accepted an unfinished execution, ignored the bound acceptance revision and skipped the worker HEAD check.

Three tests passed with an invalid inherited Git directory, a custom index path and a one-worktree caller budget. The fixture directory was empty after completion. This exercise covers local behavior only.

## Section research

### tests/model-openspec-planner.test.ts

- Lines 1–19. Exercise production adapters through the native runner and strict assertions. [Node.js](https://nodejs.org/api/test.html).
- Lines 20–27. Bind assignment evidence to a synthetic SHA-256 digest. [Node.js](https://nodejs.org/api/crypto.html).
- Lines 28–36. Use two independent changes with per-change specs and task lists. [OpenSpec](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md).
- Lines 37–44. Reject unapproved launchers and blank or absent sessions even with valid output. [Node.js](https://nodejs.org/api/assert.html).
- Lines 45–52. Check the assigned identity, private checkout omission and requested heading forms. [CommonMark](https://spec.commonmark.org/0.31.2/).
- Lines 53–58. Verify parsed response identity and derived trace metadata after dropping model-only fields. [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 59–67. Keep provider, acceptance commands and file ownership under host approval. [OpenSpec](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md).
- Lines 68–75. Check the target checkout and every expected artifact location. [OpenSpec](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md).
- Lines 76–88. Compare full document bytes, kinds and trace metadata before reporting the materialized revision. [Node.js](https://nodejs.org/api/assert.html).
- Lines 89–102. Verify refusal before writes and the approved revision, node identity and checks after approval. [Node.js](https://nodejs.org/api/assert.html).
- Lines 103–112. Reject changed file ownership, missing improvement coverage and malformed checklists. [OpenSpec](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md).
- Lines 113–122. Exercise reversed primary order, absent dependencies, duplicate drafts, cycles and overlapping ownership. [Node.js](https://nodejs.org/api/assert.html).
- Lines 123–130. Exercise absolute, empty, dot, backslash and null path forms. [Node.js](https://nodejs.org/api/fs.html).
- Lines 131–138. Remove inherited Git overrides for fixture children and give the isolated repository three worktree slots. [Git](https://git-scm.com/docs/git).
- Lines 139–145. Restore the original environment after each test through the runner cleanup hook. [Node.js](https://nodejs.org/api/process.html).
- Lines 146–155. Create a temporary repository and establish a known base commit with fixture identity. [Git](https://git-scm.com/docs/git-init).
- Lines 156–165. Require invalid batches to leave both the base commit and host status unchanged. [Git](https://git-scm.com/docs/git-status).
- Lines 166–175. Check preservation of unstaged and staged changes using the actual index entry. [Git](https://git-scm.com/docs/gitrevisions).
- Lines 176–182. Compare the new commit, single parent, exact changed path, document and session marker. [Git](https://git-scm.com/docs/git-diff).
- Lines 183–194. Read immutable content and reject missing receipts, incomplete integration and empty approved evidence. [Git](https://git-scm.com/docs/git-show).
- Lines 195–204. Check the acceptance source digest and verify uncommitted replacements cannot alter the evidence. [Git](https://git-scm.com/docs/gitrevisions).
- Lines 205–210. Require a change to the integrated acceptance file to invalidate its comparison. [Git](https://git-scm.com/docs/git-diff).
- Lines 211–219. Compare distinct committed baseline and integrated bytes under their own revision keys. [Git](https://git-scm.com/docs/git-show).
- Lines 220–227. Reject existing artifacts and release the temporary repository on errors. [Node.js](https://nodejs.org/api/fs.html).
- Lines 228–236. Register cleanup before host creation and use argument vectors for local Git processes. [Node.js](https://nodejs.org/api/child_process.html).
- Lines 237–243. Create the common base before dispatching workers. [Git](https://git-scm.com/docs/git-init).
- Lines 244–251. Build separate detached worktrees and record exact worker revisions. [Git](https://git-scm.com/docs/git-worktree).
- Lines 252–257. Reject a revision belonging to a different worker before advancing the host. [Git](https://git-scm.com/docs/git-rev-parse).
- Lines 258–265. Verify merge parent order and compare both integrated blob identities with their accepted counterparts. [Git](https://git-scm.com/docs/gitrevisions).
- Lines 266–270. Check replay stability, conflicting worker rejection and repeated recovery preservation. [Git](https://git-scm.com/docs/git-merge).
- Lines 271–279. After worker removal, resolve the recovery reference and verify the clean host state. [Git](https://git-scm.com/docs/git-update-ref).

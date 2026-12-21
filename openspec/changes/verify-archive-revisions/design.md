# Historical review and specification synchronization

Run `REQUIRE_ARCHIVE_HISTORY=1 node --test tests/archive-revisions.test.mjs` with Node 24 and full history.
Run `node openspec/changes/verify-archive-revisions/verify.mjs` for the comparison.
Exit 1 reports differences, exit 2 means the comparison could not finish, and zero requires agreement.

The candidate at `04490ce5` is a separate observation from reviewed main at `b57f593c`.
Neither trace matches the claimed digest. Searching both historical paths across reachable refs found no match
among 16 retained trace variants or the single retained versions of the schema and remediation receipt.
The editable revision `7c80712809480734bdbb4c01889cc91bf14067d4` was unavailable locally.
Preserve the three discrepancies and original receipts pending the exact source bytes.

## Section review

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.4-findings-remediation.json

- Lines 1–5. The timestamp dates local capture while remote verification remained pending. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 6–16. The workflow invoked a missing checker at 89e5c7d7. Workflow source alone cannot establish the hosted failure cause. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 17–47. Five of six relocated inputs match. The evaluation schema disagrees at both patch and reviewed main. [git-scm.com](https://git-scm.com/docs/git-cat-file).
- Lines 48–71. Checker, test, contract and mapping match their digests at 934d2bb2 and b57f593c. The mapping already existed at base. [git-scm.com](https://git-scm.com/docs/git-ls-tree).
- Lines 72–99. All six checks report success. The record preserves assertions without reproducing their execution environment. [docs.github.com](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts).
- Lines 100–104. Read the cited blocker for the historical registry version. A current lookup cannot recreate that observation. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-view).
- Lines 105–112. The task file changed across commits. Limit the modification flag to the capture operation. [git-scm.com](https://git-scm.com/docs/gitrevisions).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.4-final-architecture-review.json

- Lines 1–5. Check the change and task identifiers against the retained review. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 6–14. Recompute the input checksum. It cannot authenticate reviewer identity. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 15–17. The recorded verdict still withheld archive readiness. [github.com](https://github.com/Fission-AI/OpenSpec).
- Lines 18–27. Cross-check run ID, URL, commit and conclusion as historical metadata only. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 28–34. Hash original bytes before parsing. The later blocker changed and cannot stand in for the cited version. [git-scm.com](https://git-scm.com/docs/git-cat-file).
- Lines 35–45. Compare 56 task IDs across 28 requirements. The 49 integrated entries use commit IDs in testedTree. Only 48 report passing CI. [git-scm.com](https://git-scm.com/docs/gitrevisions).
- Lines 46–54. Bind the installation and runtime records to the policy bytes at the clean base with Git replacement disabled. [git-scm.com](https://git-scm.com/docs/git-replace).
- Lines 55–67. Three qualification runs report failure before steps started. The blocker records SDK 1.0.0 against expected 1.0.1. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-jobs).
- Lines 68–76. Exercise the retained candidate and negative controls locally. Historical live checks remain unconfirmed. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 77–78. The candidate has consistent task totals but its trace digest differs from the reviewed claim. [git-scm.com](https://git-scm.com/docs/git-rev-list).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.7-partial-spec-sync.json

- Lines 1–7. The source is the immediate parent of 4b3dc20a and lacks the main specifications directory. [git-scm.com](https://git-scm.com/docs/gitrevisions).
- Lines 8–39. Enumerate all six destinations from the tree and compare each full added requirement at sync and reconciliation. [git-scm.com](https://git-scm.com/docs/git-ls-tree).
- Lines 40–45. The reported six validations align with the destination count and exclude both missing baselines. [github.com](https://github.com/Fission-AI/OpenSpec).
- Lines 46–61. Both modified deltas require existing requirements. Confirm the original headings in restored specifications before comparing changed bodies. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md).
- Lines 62–67. Preserve the separate release and consumer blockers. Specification synchronization cannot prove publication. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-publish).
- Lines 68–73. All four flags remain false at partial synchronization. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/workflows.md).
- Lines 74–79. Follow ancestry through 561afb1c and a6518f8c to the archived tasks at 71f03c31. [git-scm.com](https://git-scm.com/docs/git-merge-base).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.7-reconciliation.json

- Lines 1–7. Confirm the recorded source precedes reconciliation and follows partial synchronization. [git-scm.com](https://git-scm.com/docs/git-merge-base).
- Lines 8–29. Distinguish the three recorded repairs from the blocked live release observation. [docs.github.com](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts).
- Lines 30–51. Compare the six named capabilities and both missing destinations with the earlier receipt and actual trees. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md).
- Lines 52–58. History shows baseline restoration followed by modification. The archive later marks all four affected tasks complete. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/workflows.md).

### verify.mjs

- Lines 1–54. Use fixed paths, direct Git arguments and local object reads. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 55–64. Require exact archived bytes before decoding records. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 65–114. Check reviewer inputs, external blockers and patch identities. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 115–153. Match individual checklist IDs, verification statuses, repositories and revisions. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 154–175. Check each required commit and report missing objects explicitly. [git-scm.com](https://git-scm.com/docs/git-cat-file).
- Lines 176–213. Compare named requirement bodies and scenarios ignoring blank lines in these historical files. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md).
- Lines 214–220. Compare sync receipts to their pinned Git and local copies. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 221–311. Verify ordered synchronization, restored baselines and 28 final requirements. [git-scm.com](https://git-scm.com/docs/git-merge-base).
- Lines 312–406. Separate patch, reviewed main and candidate inputs and return both digest values on disagreement. [git-scm.com](https://git-scm.com/docs/gitrevisions).
- Lines 407–418. Reserve separate nonzero exits for discrepancies and unavailable verification. [nodejs.org](https://nodejs.org/api/child_process.html).

### tests/archive-revisions.test.mjs

- Lines 1–16. Load the test runner and verifier directly. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 17–54. Reject changed review inputs, fabricated completion and replaced file identities. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 55–113. Require exact discrepancy names and bytes with full history. Reject a promoted CI status. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 114–129. Reject changed text, duplicate titles and modified scenario outcomes. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md).
- Lines 130–146. Supply a fresh empty Git repository and require a diagnostic and exit 2. [git-scm.com](https://git-scm.com/docs/git-init).

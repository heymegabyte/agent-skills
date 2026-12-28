## Decision

Keep the three historical documents immutable. Recompute local relationships and report conflicts using a source-only Node test. Confidence is 0.98 for local byte comparisons. No original workstation, hosted run or release was reprobed. Codex kept this independent archive review and its tests together to avoid delegating an evidence judgment.

Run `REQUIRE_ARCHIVE_HISTORY=1 node --test tests/architecture-inventory.test.mjs` in a full checkout. The ordinary invocation skips the Git comparison when the historical commits are unavailable. This suite depends on the OpenSpec archive and runs from source.

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/baseline-inventory.json

- Lines 1–5, 6–18 and 40–53 define the capture and two internally consistent dirty populations. [Git status](https://git-scm.com/docs/git-status) separates index and worktree state. The archived status text alone cannot authorize overwriting a path.
- Lines 19–39 record 852 dirty theme.tools paths. Six buckets sum to 856. The original [porcelain output](https://git-scm.com/docs/git-status) is unavailable here, so possible overlaps remain unresolved.
- Lines 54–63 identify a divergent installed checkout. Ahead and behind counts need the original [revision pair](https://git-scm.com/docs/git-rev-list) to reproduce them.
- Lines 64–80 compare [Codex instructions](https://developers.openai.com/codex/guides/agents-md/) and [Claude memory](https://code.claude.com/docs/en/memory). Preserve separate file digests.
- Lines 81–96 distinguish [Gemini context](https://geminicli.com/docs/cli/gemini-md/) and [OpenCode instructions](https://opencode.ai/docs/instructions/) from installed provider execution.
- Lines 97–111 describe missing global files. [OpenClaw workspaces](https://docs.openclaw.ai/concepts/agent-workspace) and [Paperclip adapters](https://docs.paperclip.ing/reference/adapters/overview/) use distinct execution contexts.
- Lines 112–140 and 141–162 separate seven observations from authentication. The [provenance model](https://slsa.dev/spec/v1.2/provenance) distinguishes input identity from successful execution.
- Lines 163–168, 169–196, 197–224 and 225–239 identify the change, routing tools, state, synchronization and launcher inputs. Check all ten distinct paths and the archived [schema](https://json-schema.org/understanding-json-schema/reference/array). Dirty source bytes remain unverified.
- Lines 240–248 retain all six ownership limitations. [Git status semantics](https://git-scm.com/docs/git-status) alone cannot establish authorship.

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-9.4-capability-matrix.json

- Lines 1–18 bind the installed source and two manifest digests to 89e5c7d7 using [Git blob reads](https://git-scm.com/docs/git-cat-file). Both match. The product review's b57f593c installation claim remains unverified.
- Lines 19–45 cover the [Codex instruction path](https://developers.openai.com/codex/guides/agents-md/). The subscription check and wrapper result are independent of any live turn.
- Lines 46–77 record one [Claude hook fixture](https://code.claude.com/docs/en/hooks) and a separate controlled wrapper. Hook support is scoped to the reviewed manifest.
- Lines 78–104 count the [Gemini context file](https://geminicli.com/docs/cli/gemini-md/) as partial presence. These archived observations say nothing about today's login state.
- Lines 105–131 keep [OpenCode configuration](https://opencode.ai/docs/instructions/) separate from broker availability.
- Lines 132–158 and 159–186 capture [Paperclip adapters](https://docs.paperclip.ing/reference/adapters/overview/) and [OpenClaw profiles](https://docs.openclaw.ai/concepts/agent-workspace) without remote execution.
- Lines 187–200 summarize five present profiles and one partial profile, two available authentication checks, six wrappers, one native fixture and zero live turns. Preserve those [evidence boundaries](https://slsa.dev/spec/v1.2/verifying-artifacts).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.4-architecture-verification-codex.json

- Lines 1–13 record a pending rereview at 18:35 UTC. The nominal final pass says 07:46:45 UTC on the same date. [Timestamp comparison](https://www.rfc-editor.org/rfc/rfc3339.html) leaves review order unresolved.
- Lines 14–30 compare nine source claims to [revision-specific objects](https://git-scm.com/docs/gitrevisions) at b57f593c. Seven match. Recorded ledger 5289b6aa differs from 69ce987d. Remediation c0b0f57f differs from eb8f03a6. Uncommitted inputs remain unverified.
- Lines 31–38 retain the historical validation claims. Cross-check [workflow run identity](https://docs.github.com/en/rest/actions/workflow-runs) across receipts. No hosted request was made.
- Lines 39–78 and 79–119 cover requirements 01–16. Match sorted spec titles and the exact stale, pending and blocked states. [Array counts](https://json-schema.org/understanding-json-schema/reference/array) alone cannot catch swapped IDs.
- Lines 120–159 and 160–180 cover requirements 17–28. Check controlled and installed evidence separately from [artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts). Requirement 27 retains stale state.
- Lines 181–208, 209–242 and 243–248 bind all 56 reviewed task IDs, 49 checked tasks and seven open tasks to the [reviewed revision](https://git-scm.com/docs/gitrevisions).
- Lines 249–273 compare the exact seven pending IDs with the 04490ce5 candidate ledger. Matching dispositions do not establish the [artifact digest](https://slsa.dev/spec/v1.2/verifying-artifacts).
- Lines 274–299 and 300–309 preserve six resolved findings and AV-005. No [package publication](https://docs.npmjs.com/cli/v11/commands/npm-publish) or adoption was observed by this review.
- Lines 310–317 and 318–323 preserve claim limits and reproduce the [sorted JSON checksum](https://www.rfc-editor.org/rfc/rfc8785.html). An unkeyed digest cannot authenticate a reviewer.

### tests/architecture-inventory.test.mjs

- Lines 1–32 and 33–73 use the [Node test runner](https://nodejs.org/api/test.html) for direct checks and 16 negative controls, including rehashed substitutions.
- Lines 74–96 and 97–132 compare the [schema](https://json-schema.org/understanding-json-schema/reference/object), profile classifications, counts and separate installation records.
- Lines 133–143, 144–191 and 192–199 distinguish [digest integrity](https://nodejs.org/api/crypto.html) from semantic agreement and whole-file pins.
- Lines 200–248 use [direct subprocess arguments](https://nodejs.org/api/child_process.html) and [local Git object controls](https://git-scm.com/docs/git) to avoid reading current home files or fetching missing historical objects.

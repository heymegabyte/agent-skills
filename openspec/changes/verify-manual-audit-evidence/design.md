# Manual audit evidence

Run `node --test tests/manual-publication.test.mjs tests/manual-workflows.test.mjs` with Node 24, PyYAML 6, Bash, Git and jq.
The tests run the report step in an isolated repository with a synthetic producer. They also exercise file selection with disposable workflow names.
The local CLI scanners may be absent on a hosted runner. The only allowed skips belong to those two programs, each backed by a required independent action outcome.
A passing report alone does not override scanner failure or a nonzero producer status.

The organization license is referenced only in the Gitleaks step. Its existence and validity have not been tested.
No hosted workflow, paid service, credential verification or remote release is part of this validation.

## Section review

### .github/workflows/publish.yml

- Lines 1–10. Limit routine validation to independent runners and retain manual invocation with read access. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- Lines 11–19. Use a bounded validation job with checkout credentials disabled. [github.com](https://github.com/actions/checkout).
- Lines 20–24. Request Node 24 without automatic package manager caching. [github.com](https://github.com/actions/setup-node).
- Lines 25–30. Prepare the isolated metadata parser before skill validation. [docs.python.org](https://docs.python.org/3/library/venv.html).
- Lines 31–36. Run metadata and routing checks with the installed parser. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 37–42. Use locked dependencies with lifecycle scripts disabled before the package closure check. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-ci).
- Lines 43–45. Keep the shared integration check on the selected runtime. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 46–55. Derive both instruction drift inputs from the checked out commit. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 56–63. Exercise generated instruction outcomes and destination custody without issuing a publish command. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 64–66. Use the same Python environment for pack verification. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 67–71. Run scoped platform checks and discover their regression tests. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 72–80. Keep the manual-only contract and documentation alignment checks mandatory. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 81–88. Give lint a separate checkout without persisted credentials. [github.com](https://github.com/actions/checkout).
- Lines 89–93. Use the same runtime and cache policy for both jobs. [github.com](https://github.com/actions/setup-node).
- Lines 94–99. Register the isolated parser path for later steps. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands).
- Lines 100–106. Include hidden and long-extension workflows and reject an empty inventory before checking pins. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Filename-Expansion.html).
- Lines 107–119. Use the same workflow set for YAML lint alongside both hook documents. [yamllint.readthedocs.io](https://yamllint.readthedocs.io/en/stable/configuration.html).
- Lines 120–123. Keep the Markdown pattern quoted for tool-side expansion. [github.com](https://github.com/DavidAnson/markdownlint-cli2).
- Lines 124–129. Pass the repository configuration explicitly to the formatter. [prettier.io](https://prettier.io/docs/cli).
- Lines 130–135. Keep source following and warning severity for shell analysis. [github.com](https://github.com/koalaman/shellcheck).
- Lines 136–137. Use diff mode to avoid modifying the working tree. [github.com](https://github.com/mvdan/sh).
- Lines 138–142. Keep actionlint installation versioned and scoped to this step. [go.dev](https://go.dev/ref/mod#go-install).
- Lines 143–146. Pass each workflow path as an individual actionlint argument. [github.com](https://github.com/rhysd/actionlint/blob/main/docs/usage.md).

### .github/workflows/supply-chain-pr-comment.yml

- Lines 1–10. The historical filename does not imply a pull request trigger. Only manual dispatch is enabled. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
- Lines 11–19. Use full history for scanning without retaining checkout credentials. [github.com](https://github.com/actions/checkout).
- Lines 20–24. Use Node 24 for the report and disable the package cache. [github.com](https://github.com/actions/setup-node).
- Lines 25–34. Provide the organization license to the pinned Gitleaks action only. Keep the workflow token read-only. [raw.githubusercontent.com](https://raw.githubusercontent.com/gitleaks/gitleaks-action/e0c47f4f8be36e29cdc102c57e68cb5cbf0e8d1e/README.md).
- Lines 35–41. Preserve the manual dispatch range selected by the pinned TruffleHog action. Require scan errors to fail without live verification. [raw.githubusercontent.com](https://raw.githubusercontent.com/trufflesecurity/trufflehog/d411fff7b8879a62509f3fa98c07f247ac089a51/action.yml).
- Lines 42–47. Prepare a separate Python environment before evaluating workflow references. [docs.python.org](https://docs.python.org/3/library/venv.html).
- Lines 48–55. Compare the checked out commit to the dispatch revision and retain the producer exit status. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 56–60. Slurp exactly one document and verify the project, skills root, short revision and complete check name set. [jqlang.org](https://jqlang.org/manual/).
- Lines 61–64. Only the two scanner rows may skip. Unknown or failed states cannot satisfy the predicate. [jqlang.org](https://jqlang.org/manual/).
- Lines 65–70. Recompute pass and skip counts and enforce both reported and actual process status. [jqlang.org](https://jqlang.org/manual/).
- Lines 71–74. Inspect original scanner outcomes because continuation can change their conclusions. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts).

### tests/manual-publication.test.mjs

- Lines 1–26. Load the actual workflow with duplicate key rejection and scalar trigger names. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 27–49. Check top-level permissions, jobs, checkout policy and unconditional steps. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
- Lines 50–81. Require both validation and lint commands and reject publication operations. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 82–115. Exercise negative controls for trigger, permission and command changes. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 116–130. Create hidden and long-extension fixture paths including a space and an unrelated suffix. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Filename-Expansion.html).
- Lines 131–146. Execute the Bash selection fragment with recording functions and compare its exact argument set. [nodejs.org](https://nodejs.org/api/child_process.html).

### tests/manual-workflows.test.mjs

- Lines 1–36. Discover both workflow extensions and reject duplicate mapping keys. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 37–62. Verify permissions, checkout settings, action pin shapes and guarded reusable workflow invocation. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
- Lines 63–73. Reject automatic triggers and removal of the caller guard. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
- Lines 74–94. Run the actual simple filters for URL and price reports separately from the supply chain gate. [jqlang.org](https://jqlang.org/manual/).
- Lines 95–110. Preserve controls for incomplete version reports and invalid threshold evidence. [jqlang.org](https://jqlang.org/manual/).
- Lines 111–134. Verify scanner identities, original outcome comparisons and the unconditional failure command. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions).
- Lines 135–146. Substitute a controlled producer while preserving the complete report script. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 147–164. Create a real local commit with an isolated user configuration. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 165–177. Execute the step in Bash with explicit dispatch and temporary directory bindings. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 178–198. Exercise complete local results and two permitted skips, then reject missing or multiple documents. [jqlang.org](https://jqlang.org/manual/).
- Lines 199–222. Mutate identity, row membership, counts, outcome, producer exit and dispatch revision separately. [nodejs.org](https://nodejs.org/api/test.html).

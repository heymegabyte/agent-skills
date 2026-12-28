## Decisions

Keep the existing Bash entry point and JSON envelope. Parse advisory documents with Python, already required by the repository checks. Preserve valid child bytes, count every affected report and keep advisories independent of the process exit. Four red CLI controls established the defects. The tests execute the wrapper with temporary commands. The real checkout independently exercises all 27 gates.

## Section review

### bin/lint-all.sh

- Lines 1–36. Reject unknown switches before invoking checks. Keep stdout available for machine use. [CLI guidance](https://clig.dev/) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html)
- Lines 37–56. Use a private directory with exit cleanup and discover both workflow suffixes once. [OpenBSD mktemp](https://man.openbsd.org/mktemp.1) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)
- Lines 57–94. Preserve command status and limit diagnostics after UTF-8 decoding. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [Unicode handling](https://docs.python.org/3/howto/unicode.html)
- Lines 95–100. Validate skills and packs through the source scripts. [Agent Skills](https://agentskills.io/specification) [Front matter](https://jekyllrb.com/docs/front-matter/)
- Lines 101–112. Apply pin checks and YAML validation to every discovered workflow path. [Action pinning](https://docs.github.com/en/actions/reference/security/secure-use) [yamllint](https://yamllint.readthedocs.io/en/stable/quickstart.html) [ShellCheck](https://www.shellcheck.net/wiki/SC2086)
- Lines 113–120. Match the manual workflow versions for Markdown and JSON checks. [Markdownlint](https://github.com/DavidAnson/markdownlint-cli2) [Prettier](https://prettier.io/docs/cli) [npm exec](https://docs.npmjs.com/cli/v11/commands/npm-exec/)
- Lines 121–138. Keep shell warnings and formatting checks scoped to the repository scripts. [ShellCheck](https://www.shellcheck.net/wiki/SC2086) [shfmt](https://man.archlinux.org/man/shfmt.1.en)
- Lines 139–146. Include all workflow paths in actionlint. [actionlint](https://github.com/rhysd/actionlint/blob/main/docs/usage.md) [Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)
- Lines 147–176. Keep retired model, pack, agent routing and fallback checks blocking. [Front matter](https://jekyllrb.com/docs/front-matter/) [PyYAML](https://pyyaml.org/wiki/PyYAMLDocumentation) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html)
- Lines 177–196. Validate counts, bundled modules and crosslinks before routing. [CommonMark](https://spec.commonmark.org/0.31.2/) [Agent Skills](https://agentskills.io/specification)
- Lines 197–218. Restore sequential display for compression, unresolved paths, context size and priority. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [Front matter](https://jekyllrb.com/docs/front-matter/)
- Lines 219–245. Exercise route phrasing, dropped-rule recovery, narrow routing and references. [Agent Skills](https://agentskills.io/specification) [CommonMark](https://spec.commonmark.org/0.31.2/)
- Lines 246–273. Retain generated mirrors, manifests and installed policy checks. [Codex skills](https://developers.openai.com/codex/skills/) [Git revisions](https://git-scm.com/docs/git-rev-parse)
- Lines 274–300. Run each advisory once and separate process failure from reported drift. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [Python JSON](https://docs.python.org/3/library/json.html)
- Lines 301–321. Keep quiet diagnostics visible for failed evidence and preserve hard exit semantics. [CLI guidance](https://clig.dev/) [Git hooks](https://git-scm.com/docs/githooks)
- Lines 322–345. Embed validated reports with individual statuses and count all affected sections. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [jq](https://jqlang.org/manual/)

### bin/lib/lint_report.py

- Lines 1–20. Reject duplicate fields and nonstandard numeric constants. [Python JSON](https://docs.python.org/3/library/json.html) [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 21–39. Validate required metadata, label-specific payload arrays and integer summary codes. [JSON objects](https://json-schema.org/understanding-json-schema/reference/object) [JSON arrays](https://json-schema.org/understanding-json-schema/reference/array) [Python JSON](https://docs.python.org/3/library/json.html)
- Lines 40–51. Compare child exit and declared status. Mark only valid evidence for inclusion. [Python paths](https://docs.python.org/3/library/pathlib.html) [Python JSON](https://docs.python.org/3/library/json.html)
- Lines 52–59. Bound gate output and tolerate malformed text at a byte boundary. [Unicode handling](https://docs.python.org/3/howto/unicode.html) [Python paths](https://docs.python.org/3/library/pathlib.html)

### tests/lint-reports.test.mjs

- Lines 1–46. Execute a temporary checkout with controlled commands and no external actions. [Node filesystem](https://nodejs.org/api/fs.html) [Child processes](https://nodejs.org/api/child_process.html)
- Lines 47–62. Exercise whitespace, misleading nested values, multiple drifts and both workflow suffixes. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)
- Lines 63–79. Reject invalid metadata, payloads, duplicate keys, special numbers and contradictory status. [Python JSON](https://docs.python.org/3/library/json.html) [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 80–104. Check quiet mode, single execution, UTF-8 truncation and bad switches. [Node buffers](https://nodejs.org/api/buffer.html) [Node tests](https://nodejs.org/api/test.html) [CLI guidance](https://clig.dev/)
- Lines 105–114. Parse every JSON example and reconcile counts. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [Node tests](https://nodejs.org/api/test.html)

### rules/uniform-json-output.md

- Lines 1–16. Preserve rule routing metadata and the top-level object convention. [Front matter](https://jekyllrb.com/docs/front-matter/) [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 17–34. Identify the repository and revision, UTC timestamp, payload and summary fields. [Git revisions](https://git-scm.com/docs/git-rev-parse) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html) [JSON arrays](https://json-schema.org/understanding-json-schema/reference/array)
- Lines 35–46. Separate streams and validate encoding and field shapes. [CLI guidance](https://clig.dev/) [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [Python JSON](https://docs.python.org/3/library/json.html)
- Lines 47–54. Retain actionable output checks and consistent metadata. [CLI guidance](https://clig.dev/) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html)
- Lines 55–64. Classify composed reports using parsed fields and verified process outcomes. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html)
- Lines 65–76. Retain jq recipes and shared shell helper names. [jq](https://jqlang.org/manual/) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html)
- Lines 77–85. Cross-check local consumers and documentation references. [CommonMark](https://spec.commonmark.org/0.31.2/) [Git revisions](https://git-scm.com/docs/git-rev-parse)

### reference/uniform-json-output.md

- Lines 1–26. Balance check counts and document the legacy project key and timestamp. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html)
- Lines 27–43. Provide a valid recap array and matching total. [JSON arrays](https://json-schema.org/understanding-json-schema/reference/array) [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 44–67. Demonstrate an invalid child alongside a successful blocking gate. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [Python JSON](https://docs.python.org/3/library/json.html)
- Lines 68–78. Target current advisory names and preserve the pipeline exit. [jq](https://jqlang.org/manual/) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html)
- Lines 79–87. Show a runnable empty report with canonical metadata. [Git revisions](https://git-scm.com/docs/git-rev-parse) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html)

### bin/lib/emit-json.sh

- Lines 1–28. Review escaping of representable controls, quotes and backslashes. Existing escape tests cover these cases. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html)
- Lines 29–41. Check UTC output and short revision fallback. [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html) [Git revisions](https://git-scm.com/docs/git-rev-parse)
- Lines 42–62. Preserve optional filters and canonical metadata keys. [JSON objects](https://json-schema.org/understanding-json-schema/reference/object) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html)
- Lines 63–81. Use string and integer formatters for typed arguments only. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html)

### package.json

- Lines 29–30. Preserve the lint and JSON entry points. [npm](https://docs.npmjs.com/cli/v11/using-npm/scripts/)
- Lines 61–61. Run all three source validation suites in catalog checks. [npm](https://docs.npmjs.com/cli/v11/using-npm/scripts/) [Node tests](https://nodejs.org/api/test.html)
- Lines 65–65. Keep formatting and checking versions aligned. [npm exec](https://docs.npmjs.com/cli/v11/commands/npm-exec/) [Prettier](https://prettier.io/docs/cli) [Markdownlint](https://github.com/DavidAnson/markdownlint-cli2)

# Distinguish lint skips from successful checks

The fixture command advertised success when the tool was unavailable or exited 127 after detection. Missing JSON helpers could also leave a zero exit with invalid output. The parent now validates prerequisites before collecting results. An advisory problem remains visible without changing the hard exit.

## Section review

### bin/lint-all.sh

- Lines 1–30. Keep [Bash exit codes](https://man7.org/linux/man-pages/man1/bash.1.html) distinct for success, gate failure and configuration error.
- Lines 31–47. Clear CDPATH before resolving the checkout. Check directory changes and helper availability before running gates. [ShellCheck guidance](https://www.shellcheck.net/wiki/SC2164).
- Lines 48–67. Use a private [temporary directory](https://man7.org/linux/man-pages/man1/mktemp.1.html) and preserve workflow filenames through array expansion.
- Lines 68–105. Capture command output through [Bash redirection](https://man7.org/linux/man-pages/man1/bash.1.html) and keep blocking pass, fail and skip counts separate.
- Lines 106–123. Check the [skill format](https://agentskills.io/specification), packs, pinned workflow references and [YAML configuration](https://yamllint.readthedocs.io/en/stable/configuration.html).
- Lines 124–131. Preserve quoted globs for [markdownlint](https://github.com/DavidAnson/markdownlint-cli2) and [Prettier](https://prettier.io/docs/cli).
- Lines 132–160. Report absent optional shell tools separately. Pass both workflow extensions to [actionlint](https://github.com/rhysd/actionlint).
- Lines 161–203. Verify model policy, [skill metadata](https://agentskills.io/specification), agent routing, counts and included modules through separate command statuses.
- Lines 204–229. Retain independent link, compression, path and context checks. [Markdown structure](https://spec.commonmark.org/0.31.2/) matters when evaluating links and headings.
- Lines 230–261. Keep route, recovery and reference checks distinct. A valid [skill description](https://agentskills.io/specification) alone cannot prove correct selection.
- Lines 262–285. Preserve mirror, manifest and home policy checks as separate [shell commands](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 286–321. Accept recognized states only. Require a parsed payload marker before reporting verification. Preserve original valid [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 322–342. Suppress output only for fully checked clean advisories. Keep independent [process status](https://man7.org/linux/man-pages/man1/bash.1.html) for hard gates.
- Lines 343–366. Emit info_skip alongside info_drift. Read revision metadata through [git rev-parse](https://git-scm.com/docs/git-rev-parse) and check the resulting object with a JSON parser.

### bin/check-semgrep-rules.sh

- Lines 1–41. Keep [fixture checks](https://semgrep.dev/docs/writing-rules/testing-rules) advisory and separate from whole-project scans. Reject unknown options and missing report functions.
- Lines 42–64. Detect an unavailable tool before running it. A discovered verifier returning a nonzero [exit code](https://semgrep.dev/docs/cli-reference) cannot prove the fixtures passed.
- Lines 65–78. Emit the actual outcome in human diagnostics and a boolean skip flag in [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### bin/lib/lint_report.py

- Lines 1–20. Use [decoder hooks](https://docs.python.org/3/library/json.html) to reject duplicate keys and nonstandard numeric constants.
- Lines 21–49. Compare integer counts against rows and reject booleans as counts. Only stale pricing references indicate drift under the local pricing policy. [JSON types](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 50–80. Distinguish unusable reports from well-formed evidence of failure. Mark only readable, parsed [files](https://docs.python.org/3/library/pathlib.html) for embedding.
- Lines 81–88. Read a bounded diagnostic prefix and tolerate partial UTF-8 at the boundary. Preserve [UTF-8 output](https://www.rfc-editor.org/rfc/rfc8259).

### tests/lint-reports.test.mjs

- Lines 1–49. Use isolated trees and [test cleanup hooks](https://nodejs.org/api/test.html). Route fixture checks through a real shell process.
- Lines 50–107. Verify both filename extensions, single execution, hard exit, contradictory JSON and quiet mode. Compare [process results](https://man7.org/linux/man-pages/man1/bash.1.html) to summary fields.
- Lines 108–141. Parse the [documented JSON](https://www.rfc-editor.org/rfc/rfc8259) and verify missing helpers stop execution. Reject stale references and inconsistent counts.
- Lines 142–180. Check missing kit, success and verifier exits 1, 2 and 127 without requiring a live [Semgrep installation](https://semgrep.dev/docs/writing-rules/testing-rules).
- Lines 181–202. Verify empty helpers, unannotated prices, boolean counts and invalid skip claims with [negative controls](https://nodejs.org/api/test.html).

### rules/uniform-json-output.md

- Lines 1–53. Keep metadata and process exit observable. Preserve the distinction between [JSON integer and boolean values](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 54–86. Count explicit skips separately. Consumers can inspect each child and parent through [jq](https://jqlang.org/manual/).

### reference/uniform-json-output.md

- Lines 1–43. Check both example envelopes against the [JSON grammar](https://www.rfc-editor.org/rfc/rfc8259) and their row counts.
- Lines 44–78. Verify one clean result, one failed report and one skipped check in the [composed JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 79–98. Use [jq filters](https://jqlang.org/manual/) for inspection and preserve the pipeline exit when enforcing a blocking check.

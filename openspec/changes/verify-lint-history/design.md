## Scope

Use Python 3 in isolated mode for one pass over plain text logs. Keep Bash as the public entrypoint and reuse the JSON metadata helper. Text formats vary and a repeated ID may describe a single unfixed incident. A human reviews every suggestion.

### bin/lint-auto-improve.sh

- Lines 1–11. Resolve the shared helper before changing projects. Avoid empty pipeline failures under strict shell options. [Bash](https://www.man7.org/linux/man-pages/man1/bash.1.html) [ShellCheck](https://www.shellcheck.net/wiki/SC2030)
- Lines 12–30. Parse flags once and resolve metadata in the selected project. [Git revision lookup](https://git-scm.com/docs/git-rev-parse) [CLI guidelines](https://clig.dev/)
- Lines 31–55. Start isolated Python, capture one clock value and send progress to stderr. [Python isolation](https://docs.python.org/3/using/cmdline.html) [Python time](https://docs.python.org/3/library/time.html)
- Lines 56–72. Recognize supported rule ID positions and remove terminal color sequences before matching. [ESLint](https://eslint.org/docs/latest/use/formatters/) [Python patterns](https://docs.python.org/3/library/re.html)
- Lines 73–90. Scan direct regular files once without following links. Limit ages to the rolling interval and skip non-rule reports. [Python filesystem](https://docs.python.org/3/library/os.html) [Python time](https://docs.python.org/3/library/time.html)
- Lines 91–96. Rank counts deterministically and report only qualifying top twenty entries. [Python counters](https://docs.python.org/3/library/collections.html)
- Lines 97–100. Create unique review artifacts in the project for each invocation. [Python tempfile](https://docs.python.org/3/library/tempfile.html)
- Lines 101–116. Request the top ID through the wrapper in a temporary workspace with bounded execution and advisory failure handling. [OpenCode](https://opencode.ai/docs/cli/) [Python subprocess](https://docs.python.org/3/library/subprocess.html)
- Lines 117–131. Check returned YAML when a validator exists, retaining failed files under the reported path. [Semgrep](https://semgrep.dev/docs/cli-reference)
- Lines 132–146. Preserve proposals for manual review even when the optional draft fails. [Rule testing](https://semgrep.dev/docs/writing-rules/testing-rules)
- Lines 147–151. Emit the same metadata and payload fields even for a zero count. [Python JSON](https://docs.python.org/3/library/json.html)

### commands/improve-lint.md

- Lines 1–7. Align command metadata and argument hints with the explicit opt-in. [Command metadata](https://code.claude.com/docs/en/slash-commands)
- Lines 8–19. Document Bash and npm entrypoints and the project directory argument. [Bash](https://www.man7.org/linux/man-pages/man1/bash.1.html) [CLI guidelines](https://clig.dev/)
- Lines 20–26. Describe the text heuristic, ranking limits and machine output. [ESLint](https://eslint.org/docs/latest/use/formatters/) [Python JSON](https://docs.python.org/3/library/json.html)
- Lines 27–32. Keep optional drafting distinct from manual validation and approval. [OpenCode](https://opencode.ai/docs/cli/) [Semgrep](https://semgrep.dev/docs/cli-reference)
- Lines 33–37. Require positive and negative examples before moving proposed rules into use. [Rule testing](https://semgrep.dev/docs/writing-rules/testing-rules)

### tests/lint-history.test.mjs

- Lines 1–18. Copy only the script and metadata helper to a temporary fixture and register cleanup. [Node test](https://nodejs.org/api/test.html)
- Lines 19–33. Substitute local executables and inspect the actual process exit and stdout. [Node child processes](https://nodejs.org/api/child_process.html)
- Lines 34–49. Verify empty reports across missing, unrelated and below-threshold inputs. [Python JSON](https://docs.python.org/3/library/json.html) [Node assertions](https://nodejs.org/api/assert.html)
- Lines 50–68. Vary age, entry type, path, order and repeated invocation to check proposal isolation. [Python filesystem](https://docs.python.org/3/library/os.html) [Python tempfile](https://docs.python.org/3/library/tempfile.html)
- Lines 69–81. Exercise validator failure, success and provider failure with stubs. [Node child processes](https://nodejs.org/api/child_process.html) [Semgrep](https://semgrep.dev/docs/cli-reference)
- Lines 82–92. Reject invalid arguments and linked history directories. [Python filesystem](https://docs.python.org/3/library/os.html) [CLI guidelines](https://clig.dev/)
- Lines 93–110. Verify colored text, rule formats, path exclusions and the ranking cap. [ESLint](https://eslint.org/docs/latest/use/formatters/) [Python patterns](https://docs.python.org/3/library/re.html)

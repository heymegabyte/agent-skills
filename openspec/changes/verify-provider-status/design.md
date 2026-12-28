## Decision

Keep the Bash command and the existing JSON keys. Use Node for argument handling, subprocess limits and serialization. Add Claude and Antigravity status. Limit the Antigravity route to two exact argument vectors. A listed model and a successful sign-in are distinct observations.

## Research by section

### bin/provider-capability.sh

- Lines 1–7. Resolve the executable location and preserve separate arguments for the Node helper. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [Filesystem](https://nodejs.org/api/fs.html) [ShellCheck](https://www.shellcheck.net/wiki/SC2086)

### bin/lib/provider-capability.mjs

- Lines 1–19. Observe billing overrides as booleans and strip them from probe environments. [Claude environment](https://code.claude.com/docs/en/env-vars) [Codex noninteractive mode](https://developers.openai.com/codex/noninteractive/) [Node process](https://nodejs.org/api/process.html)
- Lines 20–32. Distinguish installed executables from directories and missing files. [Filesystem](https://nodejs.org/api/fs.html) [Node process](https://nodejs.org/api/process.html)
- Lines 33–43. Disable interactive stdin, cap subprocess output and bound individual checks. Ignore broker and Antigravity status output entirely. [Child processes](https://nodejs.org/api/child_process.html) [OWASP logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- Lines 44–48. Drop unrecognized version lines instead of forwarding diagnostics. [Semantic versions](https://semver.org/) [Input boundaries](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Input_boundary_assertion)
- Lines 49–66. Use Antigravity status exits, the Codex ChatGPT status and the Claude JSON boolean. Reject unsuccessful and unrecognized results. [Antigravity commands](https://antigravity.google/docs/cli/reference/) [Codex status](https://developers.openai.com/codex/auth/) [Claude CLI](https://code.claude.com/docs/en/cli-reference)
- Lines 67–75. Keep only matching provider/model identifiers and deduplicate while retaining order. Model listing does not prove billing or execution. [OpenCode CLI](https://opencode.ai/docs/cli/) [Model identifiers](https://opencode.ai/docs/models/)
- Lines 76–95. Use the fleet broker presence contract only. Quiet output bypasses unrelated probes. Return a single JSON value and a separate usage error. [Argument parser](https://nodejs.org/api/util.html) [JSON](https://www.rfc-editor.org/rfc/rfc8259.html) [OWASP logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

### bin/with-subscription-cli.sh

- Lines 1–16. Keep familiar entry points and use usage status 2 for unsupported inputs. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [ShellCheck](https://www.shellcheck.net/wiki/SC2086)
- Lines 17–27. Restrict Antigravity diagnostics to exact argument boundaries, including a negative control for interactive login. [Antigravity commands](https://antigravity.google/docs/cli/reference/) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html)
- Lines 28–37. Resolve external executables, remove listed overrides in the child and propagate the executable exit code. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [Claude environment](https://code.claude.com/docs/en/env-vars) [Codex noninteractive mode](https://developers.openai.com/codex/noninteractive/)

### rules/agent-provider-policy.md

- Lines 145–153. Explain local status, presence-only checks and billing limits. Keep Antigravity distinct from Gemini CLI. [Antigravity commands](https://antigravity.google/docs/cli/reference/) [Gemini CLI](https://geminicli.com/docs/get-started/authentication/) [OpenCode CLI](https://opencode.ai/docs/cli/) [Codex noninteractive mode](https://developers.openai.com/codex/noninteractive/)

### tests/provider-status.test.mjs

- Lines 1–47. Build synthetic commands and a disposable home with sentinels for untrusted output. [Node tests](https://nodejs.org/api/test.html) [Filesystem](https://nodejs.org/api/fs.html) [OWASP logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- Lines 48–82. Verify output channels, status signals and the quiet call inventory. [Child processes](https://nodejs.org/api/child_process.html) [Node tests](https://nodejs.org/api/test.html)
- Lines 83–118. Cover status failures, missing CLI files, excessive output and inherited billing overrides. [Claude environment](https://code.claude.com/docs/en/env-vars) [Codex noninteractive mode](https://developers.openai.com/codex/noninteractive/) [Child processes](https://nodejs.org/api/child_process.html)
- Lines 119–148. Verify exact Antigravity arguments, timeout behavior, pass-through and missing executables. [Antigravity commands](https://antigravity.google/docs/cli/reference/) [ShellCheck](https://www.shellcheck.net/wiki/SC2086) [Child processes](https://nodejs.org/api/child_process.html)

### package.json

- Lines 59–61. Register routing and capability controls in the existing local checks. [Node tests](https://nodejs.org/api/test.html) [Python invocation](https://docs.python.org/3/using/cmdline.html)
- Lines 178–178. Include the reviewed date utility in the published files. [Package files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/)

### bin/check-package-closure.mjs

- Lines 87–92. Require byte equality for the newly reviewed scripts, helper modules, policy, schema and template. [Filesystem](https://nodejs.org/api/fs.html) [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/)

## Evidence boundary

Status probes use synthetic executables. A separate installed Antigravity version and status check confirmed the CLI and its zero exit code. No inference, credential retrieval, live broker call or remote model discovery was used. Timeout, incompatible formats and absent clients produce negative signals.

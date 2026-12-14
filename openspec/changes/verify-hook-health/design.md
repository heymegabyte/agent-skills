## Decision

Audit command declarations statically. A regular file on disk establishes presence. A real hook's permissions, trust, shell environment, inputs, output, execution and effects require separate evidence. Unsupported commands remain visible in the unchecked count. The existing CI gate checks missing files.

## Research by section

### bin/hook-health.mjs

- Lines 1–23. Preserve the positional settings input and existing flags. Look for the standard plugin manifest when the installed package omits checkout settings. [Claude settings](https://code.claude.com/docs/en/settings) [Plugin hooks](https://code.claude.com/docs/en/plugins-reference)
- Lines 24–34. Prefer supplied Claude roots. Infer conventional project and plugin locations only as static defaults and use the working directory for ordinary relative paths. [Hook placeholders](https://code.claude.com/docs/en/hooks) [Home directory](https://nodejs.org/api/os.html#oshomedir) [Path resolution](https://nodejs.org/api/path.html)
- Lines 35–72. Handle quoted paths and the catalog's common diagnostic suffix. Keep compound and dynamic syntax outside the supported subset. Shell parsing depends on quoting and redirection. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [PowerShell parsing](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_parsing)
- Lines 73–109. An explicit args vector preserves each argument as one element. Select the script operand for recognized interpreter modes. Avoid guessing module or eval inputs. [Claude command hooks](https://code.claude.com/docs/en/hooks) [Python interface options](https://docs.python.org/3/using/cmdline.html) [Node CLI](https://nodejs.org/api/cli.html)
- Lines 110–137. Check group shape, command text and optional arguments before emitting a table. Skip non-command handlers. Require a regular file for a positive path result. [Matcher groups](https://code.claude.com/docs/en/hooks) [File status](https://nodejs.org/api/fs.html)
- Lines 138–156. Escape table fields and omit unchecked expressions, script arguments and log lines. Report unsupported forms separately. [JSON escaping](https://www.rfc-editor.org/rfc/rfc8259.html#section-7) [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- Lines 157–184. Check file type before reading a bounded tail. Count keyword matches over at most ten lines. A line crossing the start of the buffer is discarded. Mark a short sample when truncated. [File descriptors](https://nodejs.org/api/fs.html) [Buffers](https://nodejs.org/api/buffer.html) [Log exclusions](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- Lines 185–215. Reject extra positional arguments and conflicting log flags. Avoid quoting raw JSON parsing errors. Follow the repository's rotation path for the selected home with the prior temporary path as fallback. [Argument parsing](https://nodejs.org/api/util.html#utilparseargsconfig) [JSON syntax](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 216–221. Return status 2 for argument errors. Allow standard streams to drain through exitCode. [Process I/O](https://nodejs.org/api/process.html) [Node console](https://nodejs.org/api/console.html)

### tests/hook-health.test.mjs

- Lines 1–34. Create disposable settings, scripts, homes and logs under a temporary directory with spaces. Use argument arrays for child processes. [Node tests](https://nodejs.org/api/test.html) [Child process](https://nodejs.org/api/child_process.html) [File URLs](https://nodejs.org/api/url.html)
- Lines 35–54. Confirm that interpreter options and additional script arguments leave the expected file path intact. [Shell quoting](https://man7.org/linux/man-pages/man1/bash.1.html) [Python flags](https://docs.python.org/3/using/cmdline.html)
- Lines 55–71. Cover missing files, directories, script arguments with whitespace, project and plugin data placeholders and fallback suffixes. [Hook forms](https://code.claude.com/docs/en/hooks) [File status](https://nodejs.org/api/fs.html)
- Lines 72–87. Copy the reporter into a temporary distribution with only a plugin manifest, then add checkout settings and verify precedence. [Claude plugin manifest](https://code.claude.com/docs/en/plugins-reference) [File copying](https://nodejs.org/api/fs.html)
- Lines 88–112. Dynamic inputs include a synthetic marker command. Assert no marker file and no raw argument text in the result. [Node eval](https://nodejs.org/api/cli.html) [Python modules](https://docs.python.org/3/using/cmdline.html) [Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- Lines 113–131. Verify malformed groups, arguments and JSON fail without stack traces or private content. [Claude hooks](https://code.claude.com/docs/en/hooks) [Argument parsing](https://nodejs.org/api/util.html)
- Lines 132–154. Test counts on empty, missing, long and CRLF logs. Verify home-based rotation with synthetic data only. [Node file reads](https://nodejs.org/api/fs.html) [Home directory](https://nodejs.org/api/os.html)
- Lines 155–161. Verify large failing CI output still reaches the summary. [Node process exit](https://nodejs.org/api/process.html) [Child buffers](https://nodejs.org/api/child_process.html)

## Verification boundary

- All eight groups use synthetic files. The baseline failed seven groups. Additional cases check assignment privacy and the home-relative log path.
- Log matches are advisory. Partial shell analysis cannot resolve all runtime commands or establish that hooks were enabled.
- Invalid settings now return status 1 in both modes. The reporter checks command entries only and emits plain text. An unsupported shell remains unchecked.
- No real home, hook, account or live log was inspected. Package selection was exercised with a synthetic installation.

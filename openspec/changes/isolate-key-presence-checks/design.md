# Key presence and configuration isolation

## Operator notes

- Run `bin/check-required-keys.sh [mode]` in the project with Node 24 on PATH. Modes are saas, portfolio, local-business, non-profit and other. Omission selects other.
- A complete legacy profile exits 0. Missing names exit 1. Invalid invocation exits 2 before loading configuration.
- The env label covers inherited settings and supported literal assignments in CLAUDE_ENV_FILE, .env.local and .dev.vars. Each file is checked independently. The last assignment to a name in that file wins.
- The check inventories sources. A deployment runtime can apply different precedence. An explicit empty setting in one source cannot erase another source from this inventory.
- Shell evaluation is unsupported. Keep hook commands separate from literal settings. Use trusted HOME and PATH values and the approved get-secret executable.
- Local files must be regular, at most one MiB and have no final symlink. Plain host templates are checked before the bounded broker fallback.
- Verify provider status separately. A nonempty value can still be expired, invalid or intended for another tenant. Never paste values into a report.
- The log contains only timestamp, mode, completion and missing count. Logging failure warns on stderr and leaves the presence result intact.
- Run `node --test tests/required-key-presence.test.mjs tests/environment-example.test.mjs` for isolated checks. No real broker or provider account is needed.

## Section review

### bin/check-required-keys.sh

- Lines 1–15. Validate invocation before collecting inputs. Remove the unrelated worktree path and all shell sourcing. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html).
- Lines 16–17. Preserve the legacy inventory while keeping the existing scoped token recommendation for new integrations. [developers.cloudflare.com](https://developers.cloudflare.com/fundamentals/api/get-started/keys/).
- Lines 18–21. Separate inherited billing overrides from readiness requirements. [developers.openai.com](https://developers.openai.com/codex/auth/).
- Lines 22–35. Retain per-mode arrays and handle the empty other profile under Bash nounset. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Arrays.html).
- Lines 36–46. Pass mode and names only to Node through positional arguments. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 47–52. Locate host-specific templates beneath an absolute home and exclude empty settings. [www.chezmoi.io](https://www.chezmoi.io/user-guide/password-managers/).
- Lines 53–66. Open files without following final links or waiting on named pipes. Check size and type before reading. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 67–78. Collect assignment names from literal dotenv syntax including export prefixes. [nodejs.org](https://nodejs.org/api/environment_variables.html).
- Lines 79–97. Consume multiline values as one record and reject unclosed quotes or shell substitutions. [nodejs.org](https://nodejs.org/api/util.html#utilparseenvcontent).
- Lines 98–104. Use the runtime dotenv parser for supported values and retain only the set of present names. [nodejs.org](https://nodejs.org/api/util.html#utilparseenvcontent).
- Lines 105–109. Warn about inherited overrides on stderr without printing values. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 110–113. Treat hook file entries as data and remove checked names from the broker environment. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 114–119. Avoid counting an unevaluated chezmoi template as a resolved value. [www.chezmoi.io](https://www.chezmoi.io/user-guide/password-managers/).
- Lines 120–127. Use a fixed broker argument vector with a timeout, output bound and independent success and content checks. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 128–139. Serialize one JSON result and replace plaintext disclosure guidance with a secure configuration hint. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 140–147. Inspect diagnostic directory components and reject symlinks. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 148–153. Require an owned single-link regular log with owner-only mode. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 154–161. Append one UTC count record and keep logging failure separate from configuration status. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3339).

### .env.example

- Lines 34–41. List the four warning-only names without example values. Keep product settings separate from internal CLI routing. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).

### rules/agent-provider-policy.md

- Lines 163–164. Separate this local presence inventory from provider authentication status. No CLI login or inference runs here. [developers.openai.com](https://developers.openai.com/codex/auth/).

### tests/required-key-presence.test.mjs

- Lines 1–17. Run the installed shell entry point inside isolated test directories. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 18–38. Build an independent expected name inventory for all five modes. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 39–69. Use temporary homes and a controlled executable path. Reject fixture value markers on either output stream. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 70–95. Verify exact missing and present lists, private file permissions and count-only audit records. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 96–120. Exercise local settings and a synthetic unrelated worktree. Check that shell statements remain inert. [developers.cloudflare.com](https://developers.cloudflare.com/workers/local-development/environment-variables/).
- Lines 121–135. Use a synthetic broker to distinguish empty success, nonempty failure and valid fallback. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 136–148. Require warnings for each inherited override without changing the required key count. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 149–162. Prove invalid inputs do not start a broker and an existing log link cannot redirect writes. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 163–186. Test multiline contents, duplicate assignments, links and unresolved substitutions. [nodejs.org](https://nodejs.org/api/environment_variables.html).
- Lines 187–194. Reject a linked diagnostic directory without blocking a valid presence report. [nodejs.org](https://nodejs.org/api/fs.html).

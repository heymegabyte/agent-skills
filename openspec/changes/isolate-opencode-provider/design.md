# OpenCode route and credential boundaries

## Decisions

- Use the installed client's model syntax. Require one supported route before acquiring an environment credential. Treat unsupported or unreadable defaults as configuration failures.
- Preserve the direct native API entry preference in local policy. A regular, account-owned, mode 0600 file at the default or absolute XDG path supplies a presence signal only.
- Use Python 3.9 or newer for isolated native inspection, broker lookup and configuration probes. Broker output must be one printable ASCII token of at most 16 KiB with an optional line ending.
- A failed broker, invalid value or 2.5 second timeout stops the launch. Environment credentials bypass the broker. Keep native authentication and account permissions under OpenCode control.
- Environment filtering covers the named variables. OpenCode can still load its own configured providers, credentials and plugins. This wrapper cannot establish billing, revoke file access or prove a remote model mapping.
- Roll back the wrapper, tests and policy together if the installed client changes its native credential format. No account files require migration.

## Verification

- OpenCode 1.19.4 recognized a synthetic DeepSeek API entry in a temporary data directory. Its debug config returned the synthetic project model.
- Negative controls reproduced ambient credential inheritance, broker failure, timeout, ambiguous routes, provider flags and native credential injection.
- Exercise both plugin overlays and verify shell syntax, formatting, ShellCheck, launcher and provider tests, and the fleet adapter integration. No paid inference or login was performed.

### bin/opencode-deepseek.sh

- Lines 1–10. Identify the gateway and direct provider roles. [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/configs).
- Lines 11–16. Use provider-qualified model identifiers. [opencode.ai](https://opencode.ai/docs/models/).
- Lines 17–26. Keep the selected secret out of auxiliary child environments. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 27–33. Use fixed diagnostics on invalid routes. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 34–46. Validate the binary pin and prefer a path lookup over shell functions. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 47–58. Preserve argument boundaries and diagnostic launches. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 59–75. Reject missing and repeated model values. [mywiki.wooledge.org](https://mywiki.wooledge.org/BashFAQ/031).
- Lines 76–89. Separate catalog positionals and option values. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 90–97. Allow direct or gateway catalog selection. [opencode.ai](https://opencode.ai/docs/providers/).
- Lines 98–106. Probe effective configuration in the selected directory with a timeout. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 107–118. Require a supported scalar model and suppress resolved configuration. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 119–128. Locate the account data root without a fixed username. [specifications.freedesktop.org](https://specifications.freedesktop.org/basedir/latest/).
- Lines 129–135. Open native auth without following the leaf link. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 136–143. Require a private regular file before treating the entry as present. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 144–154. Prefer native direct authentication and isolate unrelated routes. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 155–161. Keep broker failure observable. [www.shellcheck.net](https://www.shellcheck.net/wiki/SC2312).
- Lines 162–173. Check status and timeout before forwarding one credential. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 174–182. Reject empty or whitespace-bearing values. [mywiki.wooledge.org](https://mywiki.wooledge.org/BashFAQ/031).
- Lines 183–191. Respect pure mode and caller settings. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 192–203. Isolate recovery helper imports from the working directory. [docs.python.org](https://docs.python.org/3/using/cmdline.html).
- Lines 204–216. Resolve the verified adapter path to a file URI. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 217–228. Preserve graph plugins while adding the presentation adapter. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 229–241. Respect existing config and preserve graph evidence tools. [opencode.ai](https://opencode.ai/docs/config/).
- Lines 242–254. Append the context adapter once and keep fallback diagnostics separate. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 255–263. Export only the selected credential and preserve child exit status. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).

### tests/opencode-deepseek-launcher.test.ts

- Lines 1–13. Use isolated temporary homes and cleanup. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 14–31. Simulate provider and broker processes without live requests. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 32–52. Test explicit and configured model choices and prompt boundaries. [opencode.ai](https://opencode.ai/docs/models/).
- Lines 53–71. Check credential substitution failures and caller ownership. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 72–94. Retain graph and existing plugins when composing adapters. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 95–118. Separate pure mode and fallback cases. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 119–130. Keep existing inline config and exercise help. [opencode.ai](https://opencode.ai/docs/config/).
- Lines 131–153. Test environment boundaries through a second isolated child. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 154–169. Reject working directory imports and preserve exit status. [docs.python.org](https://docs.python.org/3/using/cmdline.html).
- Lines 170–179. Suppress failed secret output and malformed values. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 180–190. Reject ambiguous provider selection. [opencode.ai](https://opencode.ai/docs/models/).
- Lines 191–205. Check native entry preference and unsafe file mode fallback. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 206–214. Disallow partial output after a timeout. [docs.python.org](https://docs.python.org/3/library/subprocess.html).

### rules/agent-provider-policy.md

- Lines 138–144. Describe native authentication and route selection. [opencode.ai](https://opencode.ai/docs/providers/).
- Lines 145–148. Separate credential handling from evidence of live access. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 149–155. Preserve the limits of local status and listing checks. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 156–157. Replace missing repository helpers with native client commands. [opencode.ai](https://opencode.ai/docs/providers/).

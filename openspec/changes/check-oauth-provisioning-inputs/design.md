## Provisioning checks

Use `--secret-stdin` for the client secret. Command-line secrets are rejected. The existing `wire` and `set` paths now use the supplied or broker-provided client ID when checking the first response. A standalone `verify` cannot determine which client an operator intended. It checks for a single nonblank ID. All three commands require Node.js and curl. Checklist mode remains offline.

The response must be a 302 to the configured provider endpoint. Google needs the configured callback. GitHub can use its registered default when the parameter is absent. Reject duplicate query keys, explicit errors and fragments. Keep the response off the command line and out of diagnostics. A failed check after a write requires inspection of the active Worker before another attempt. This probe cannot verify consent, account identity, token exchange or session creation.

TOML inference covers the existing double-quoted patterns and APP_URL convention. Use an explicit host for other layouts. The [native delivery rule](../../../rules/oauth-client-provisioning.md) remains authoritative for Post Vision.

### bin/provision-oauth.sh

- Lines 1–20. Document deployment effects and the first response boundary. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 21–42. Disable command tracing before handling credentials. [www.gnu.org](https://www.gnu.org/software/bash/manual/bash.pdf).
- Lines 43–64. Skip commented patterns during simple TOML host inference. [toml.io](https://toml.io/en/v1.0.0#comment).
- Lines 65–91. Treat protected project signals as independent reasons to stop. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 92–105. Retain the separate registered callback checklist. [developers.google.com](https://developers.google.com/identity/protocols/oauth2/web-server).
- Lines 106–121. Choose the intended Wrangler authentication path before writing. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/system-environment-variables/).
- Lines 122–135. Supply each Worker value on standard input and stop after a failed write. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 136–174. Validate pairs before deployment and retain the client ID for each selected probe. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 175–187. Confirm both broker values after persistence. [raw.githubusercontent.com](https://raw.githubusercontent.com/Infisical/cli/main/packages/cmd/secrets.go).
- Lines 188–204. Keep explicit provisioning separate from optional shared persistence. [infisical.com](https://infisical.com/docs/cli/commands/secrets).
- Lines 205–220. Inspect the first response without following the redirect. [curl.se](https://curl.se/docs/manpage.html).
- Lines 221–228. Decode query names and values through the URL parser. [nodejs.org](https://nodejs.org/api/url.html#urlsearchparamsgetallname).
- Lines 229–243. Require one client ID and reject repeated authorization parameters. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6749.html#section-3.1).
- Lines 244–261. Document the Google web client and its redirect URI. [developers.google.com](https://developers.google.com/identity/protocols/oauth2/web-server).
- Lines 262–272. Keep GitHub callback instructions separate. [docs.github.com](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps).
- Lines 273–320. Reject repeated flags and credential arguments on unrelated commands. [www.gnu.org](https://www.gnu.org/software/bash/manual/bash.pdf).
- Lines 321–346. Check host and label lengths before invoking service tools. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc1035.html#section-2.3.4).
- Lines 347–366. Read client secrets without terminal echo and select only the requested provider. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Bash-Builtins.html).

### tests/oauth-provisioning.test.mjs

- Lines 1–14. Use a private fixture directory and the test runtime for URL parsing. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 15–47. Simulate first-hop responses with synthetic state and encoded parameters. [curl.se](https://curl.se/docs/manpage.html).
- Lines 48–60. Track Worker operations separately from broker lookups. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 61–91. Exercise shared write, readback and denied operations. [infisical.com](https://infisical.com/docs/cli/commands/secrets).
- Lines 92–101. Reject mismatched providers and origins. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9700.html).
- Lines 102–115. Verify writes stop on failure and never replay with a second identity. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 116–134. Confirm private input and readback of both stored values. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Bash-Builtins.html).
- Lines 135–148. Reject duplicate client IDs and errors even after decoding query names. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6749.html#section-3.1).
- Lines 149–159. Refuse invalid hosts and command-line secrets before a write. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc1035.html#section-2.3.4).

### tests/post-vision-oauth.test.mjs

- Lines 1–57. Replace every external service command with a recording fixture. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 58–75. Check protected hosts and overrides independently. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 76–86. Check directory, TOML and JSON configuration signals. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 87–104. Stop on unreadable configuration and retain unrelated projects. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 105–123. Exercise physical aliases and independent Worker roots. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 124–131. Confirm failed scanning prevents legacy dispatch. [nodejs.org](https://nodejs.org/api/child_process.html).

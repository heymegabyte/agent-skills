# Legacy Worker OAuth checks

The helper targets the documented legacy API route convention. Derive the actual callback from the running app before using it. See the [credential provisioning rule](../../../rules/oauth-client-provisioning.md) for staged deployment and sign-in verification.

## Section review

### bin/provision-oauth.sh

- Lines 1–41. Disable tracing and support hosts without optional style functions. [Bash options](https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html).
- Lines 42–63. Allow a missing route pattern to fall through to APP_URL. Use an explicit host for wildcard routes and complex [Wrangler configurations](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 64–79. Select the [Wrangler credential source](https://developers.cloudflare.com/workers/wrangler/system-environment-variables/) before the first write. The login option removes environment overrides for this process. Confirm the effective account separately.
- Lines 80–131. A [Worker secret update](https://developers.cloudflare.com/workers/configuration/secrets/) can deploy a version. Failure may leave a partial rollout. Inspect the active version before any retry.
- Lines 132–159. Supply values using file references supported by the installed Infisical CLI. Create the files inside a [private temporary directory](https://www.gnu.org/software/coreutils/manual/html_node/mktemp-invocation.html) and clean it up on exit.
- Lines 160–183. Inspect [curl write-out](https://curl.se/docs/manpage.html) status and redirect destination on a bounded GET. Never follow the redirect or record its query. Require the exact configured provider path.
- Lines 184–212. Match the [Google web flow](https://developers.google.com/identity/protocols/oauth2/web-server) and [GitHub authorization endpoint](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) separately.
- Lines 213–294. Use [Bash read](https://www.gnu.org/software/bash/manual/html_node/Bash-Builtins.html) for one secret line. The legacy secret argument remains compatible but can expose the value in process listings.

### tests/oauth-provisioning.test.mjs

- Lines 1–66. Isolate HOME, credentials and command lookup. Capture simulated subprocesses with [Node spawnSync](https://nodejs.org/api/child_process.html#child_processspawnsynccommand-args-options).
- Lines 67–102. Check misleading status and provider, no retry after a partial write, failed broker persistence and absence of secret markers in diagnostics. [Node assertions](https://nodejs.org/api/assert.html).

### package.json

- Lines 65–65. Include the isolated regression suite in the [catalog test run](https://nodejs.org/api/test.html). No external credentials or services are required.

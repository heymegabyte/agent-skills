# Verify credential delivery before deployment

## Evidence and migration

- Infisical 0.43.141 returned success for a synthetic file reference while sending the literal path to a loopback server. This supersedes the file-reference advice in verify-oauth-redirects.
- The same CLI sent the exact Exa value and OAuth pair with `secrets set --file /dev/stdin`. Each plain read returned the expected synthetic value. The local HTTP fixture used a temporary home and dummy token.
- Use explicit `verify` or `wire`. Both send one potentially billable request. Use `--name` with an EXA component and `--binding` for arbitrary Worker names. Use `--from-broker` to import from the host.
- Set the Worker environment separately from the Infisical environment. Select login before writing. Use only trusted project directories and Wrangler executables.
- The helpers require single-token values for dotenv transport. Shared writes require read access. A partial broker or Worker write can persist. Inspect both destinations before recovery.
- The fixtures exercise provider failures without real accounts. They cannot establish a live balance, deployment outcome or completed OAuth flow.

## Section review

### bin/provision-exa.sh

- Lines 1–10. Distinguish successful search from a balance check and suppress tracing. [exa.ai](https://exa.ai/docs/reference/search).
- Lines 11–28. Explain immediate deployment and explicit command selection. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 29–48. Separate usage and operational failures. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 49–81. Reject duplicate options and missing arguments before access. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 82–90. Separate binding, source name and environment selectors. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/environments/).
- Lines 91–99. Require a configuration file and installed CLI for writes. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 100–112. Remove selected environment keys before child execution. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 113–132. Use explicit project reads and restrict fallback to host lookup. [infisical.com](https://infisical.com/docs/cli/commands/secrets).
- Lines 133–140. Pass the validated header on stdin and disable default curl configuration. [curl.se](https://curl.se/docs/manpage.html).
- Lines 141–151. Stop on transport, payment, throttling or unexpected status. [exa.ai](https://exa.ai/docs/reference/error-codes).
- Lines 152–162. Stream one dotenv record and compare the stored value. [raw.githubusercontent.com](https://raw.githubusercontent.com/Infisical/cli/v0.43.141/packages/cmd/secrets.go).
- Lines 163–174. Attempt the Worker write once with the selected identity. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/commands/).

### tests/exa-provisioning.test.mjs

- Lines 1–22. Isolate fixtures and record argument or environment leakage. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 23–33. Check curl flags and exact header delivery with synthetic data. [curl.se](https://curl.se/docs/manpage.html).
- Lines 34–46. Simulate failed persistence, stale reads and uncertain deployment. [infisical.com](https://infisical.com/docs/cli/commands/secrets).
- Lines 47–64. Use a bounded subprocess with isolated command lookup and trace checks. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 65–75. Require early rejection without provider calls. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 76–86. Exercise malformed credentials and read-only verification. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 87–96. Cover transport errors and unsuccessful HTTP responses. [exa.ai](https://exa.ai/docs/reference/error-codes).
- Lines 97–107. Ensure login selection and one deployment attempt. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 108–124. Assert write and readback ordering before deployment. [infisical.com](https://infisical.com/docs/cli/commands/secrets).
- Lines 125–135. Reject failed command output and avoid rewriting a project source. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 136–147. Restrict legacy key fallback to the default source. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 148–155. Keep the Worker binding independent of host lookup. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/environments/).

### bin/provision-oauth.sh

- Lines 132–137. Constrain unquoted dotenv input to literal tokens. [github.com](https://github.com/joho/godotenv).
- Lines 138–144. Send both fields through stdin and require successful matching reads. [raw.githubusercontent.com](https://raw.githubusercontent.com/Infisical/cli/v0.43.141/packages/cmd/secrets.go).
- Lines 145–160. Fail before Worker operations on incomplete shared storage. [developers.google.com](https://developers.google.com/identity/protocols/oauth2/resources/best-practices).

### tests/oauth-provisioning.test.mjs

- Lines 1–33. Simulate first-hop redirect checks in a temporary project. [developers.google.com](https://developers.google.com/identity/protocols/oauth2/web-server).
- Lines 34–46. Represent separate provider credentials and partial writes. [docs.github.com](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/best-practices-for-creating-an-oauth-app).
- Lines 47–64. Check exact dotenv records and simulate missing or mismatched readback. [infisical.com](https://infisical.com/docs/cli/commands/secrets).
- Lines 65–77. Isolate child processes and inspect simulated calls. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 78–87. Reject incorrect status, origin and provider. [developers.google.com](https://developers.google.com/identity/protocols/oauth2/web-server).
- Lines 88–101. Require failures to propagate without replay. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 102–119. Verify both reads precede deployment and stop on partial failure or injected records. [nodejs.org](https://nodejs.org/api/assert.html).

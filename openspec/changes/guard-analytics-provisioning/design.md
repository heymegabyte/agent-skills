# Analytics provisioning

## Operator guide

- Use Node 24 with both files together. Run `bin/provision-analytics.sh demo demo.example` only when authorized to create resources.
- Select the intended tenant before running. Google application default credentials enable GA4 and GTM together. Set numeric `GA4_ACCOUNT_ID` and `GTM_ACCOUNT_ID` for multiple accounts.
- `GA4_TIMEZONE` and `GA4_CURRENCY` default to America/New_York and USD. Newly created properties request fourteen months of event retention.
- Use `POSTHOG_PERSONAL_API_KEY` for the current organization and `SENTRY_AUTH_TOKEN` for Sentry. Both fall back to the installed get-secret command.
- Trust only your own `POSTHOG_HOST` HTTPS origin. The default is US Cloud. Set `SENTRY_ORG` and `SENTRY_TEAM` to override megabyte-labs.
- Missing credentials skip their provider. Zero usable credentials fail. Data on stdout contains public integration values. Parse assignments as data and never evaluate shell output.
- The command reports a unique private analytics.env path on stderr. Remove that artifact after consuming it.
- `LOCAL_ENV` accepts an existing, single-link regular file with one assignment per line. Keep multiline secrets separate. Changed files receive owner-only permissions.
- `WRANGLER_PUSH=1` uses installed Wrangler to set SENTRY_DSN and can deploy a Worker version. The third argument selects the Worker and defaults to the slug.
- Provider writes are independent. After failure inspect any newly created resources, including retention settings, before retrying. Avoid concurrent runs for one destination.
- The script reads the first Sentry key page and requires an active public key there. A missing key fails the run. It never attempts another project creation for key lookup failures.

## Reproduction

At 9188e7fa a local curl substitute returned a single unrelated PostHog project and a denied creation.
The command printed the unrelated key. The new fixture requires failure and unchanged local configuration.
Run `node --test tests/analytics-provisioning.test.mjs` for isolated tests. No live API, registry, secret store or Worker is required.

## Section review

### bin/provision-analytics.sh

- Lines 1–5. Replace shell interpolation, side effects from optional styling hooks and predictable output paths with a quoted handoff to the sibling Node module. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html).

### bin/provision-analytics.mjs

- Lines 1–13. Use built-in filesystem operations and unique private paths. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 14–33. Validate identifier shapes and reject ambiguous matches before constructing resource paths. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 34–49. Reject redirects at request time and separate a project lookup 404 from other failures. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect).
- Lines 50–70. Retain filters, encode page tokens and bound pagination with repeat detection. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/accounts/list).
- Lines 71–75. Require a configured account if the accessible account list is ambiguous. [developers.google.com](https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts/list).
- Lines 76–83. Validate GA4 account resource names before selecting the parent. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/accounts/list).
- Lines 84–90. Use a parent filter and exact display name across all property pages. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/properties/list).
- Lines 91–100. Serialize property settings and verify the returned parent when present. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/properties/create).
- Lines 101–104. Limit retention changes to a new property with an explicit field mask. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/properties/updateDataRetentionSettings).
- Lines 105–110. Match web streams by HTTPS root with optional trailing slash. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/properties.dataStreams/list).
- Lines 111–118. Validate the resulting stream and measurement identifier after creation. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/properties.dataStreams/create).
- Lines 119–123. Resolve GTM independently using its own account field. [developers.google.com](https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts/list).
- Lines 124–128. Inspect every container page before concluding that a container is missing. [developers.google.com](https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts.containers/list).
- Lines 129–146. Create a web container and validate public and administrative identifiers separately. [developers.google.com](https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts.containers/create).
- Lines 147–155. Resolve the current PostHog organization at the configured HTTPS origin. [posthog.com](https://posthog.com/docs/api/organizations).
- Lines 156–173. Bind continuation URLs to the original origin and project list path. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 174–182. Reject unrelated project responses and credentials outside the expected public project key format. [posthog.com](https://posthog.com/docs/api/projects).
- Lines 183–189. Check the Sentry project itself before deciding to create. [docs.sentry.io](https://docs.sentry.io/api/projects/retrieve-a-project/).
- Lines 190–195. Create under the selected organization and team and confirm the slug. [docs.sentry.io](https://docs.sentry.io/api/projects/create-a-new-project/).
- Lines 196–200. Inspect active keys and select the public DSN only. [docs.sentry.io](https://docs.sentry.io/api/projects/list-a-projects-client-keys/).
- Lines 201–229. Replace exact assignments and reject duplicate destinations while retaining unrelated lines. [vite.dev](https://vite.dev/guide/env-and-mode).
- Lines 230–245. Recheck file contents and identity before replacing with an exclusively created sibling. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 246–254. Use argument arrays, bounded waits and isolated command output. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 255–261. Request the application default access token independently of the two service credentials. [cloud.google.com](https://cloud.google.com/sdk/gcloud/reference/auth/application-default/print-access-token).
- Lines 262–280. Validate arguments and optional local destination before requesting resources. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 281–297. Run configured providers in order and withhold output on failure. [nodejs.org](https://nodejs.org/api/globals.html).
- Lines 298–313. Pass the DSN via stdin and require a successful explicit Worker update before local replacement. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 314–335. Keep diagnostic messages on stderr and emit the validated assignments after saving a private artifact. [nodejs.org](https://nodejs.org/api/fs.html).

### tests/analytics-provisioning.test.mjs

- Lines 1–23. Use synthetic identities and reserved example domains. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 24–61. Inject a bounded queue of responses and check per-provider authorization and redirect policy. [nodejs.org](https://nodejs.org/api/globals.html).
- Lines 62–83. Verify encoded continuation tokens and reuse on subsequent pages. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/properties/list).
- Lines 84–98. Exercise ambiguous accounts, invalid payloads, duplicate matches and repeated pagination tokens. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/accounts/list).
- Lines 99–121. Reject cross-organization pages, failed creation, unrelated keys and invalid assignment characters. [posthog.com](https://posthog.com/docs/api/projects).
- Lines 122–145. Exercise inactive keys, missing projects and missing key lists separately. [docs.sentry.io](https://docs.sentry.io/api/projects/list-a-projects-client-keys/).
- Lines 146–173. Inspect provider write methods, destinations and serialized payloads. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/properties.dataStreams/create).
- Lines 174–200. Verify private permissions, repeated writes, symlinks, duplicate keys and failed creation. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 201–232. Check the Worker argument vector and prevent local updates on failure. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 233–271. Run the real shell entry point with a preloaded fake transport, isolated credentials and temporary storage. [nodejs.org](https://nodejs.org/api/child_process.html).

### docs/ARCHITECTURE.md

- Lines 485–488. The [filesystem inventory](https://nodejs.org/api/fs.html) now counts 223 top-level tools.
- Lines 653–654. The generated index lists the [Node entry point](https://nodejs.org/api/process.html) beside the shell command.

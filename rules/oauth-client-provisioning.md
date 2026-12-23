---
name: "oauth-client-provisioning"
description: Use when configuring Google or GitHub web sign-in, matching callbacks to the deployed origin or verifying a client rollout.
last_reviewed: 2026-12-23
superseded_by: null
priority: 3
pack: "platform"
triggers:
  - "oauth"
  - "google client id"
  - "GOOGLE_CLIENT_ID"
  - "GOOGLE_CLIENT_SECRET"
  - "sign in with google"
  - "github oauth"
  - "oauth client"
  - "social login"
paths: []
---

# OAuth Client Provisioning

Use the application's installed authentication runtime to derive the
canonical origin, exact callback, provider scopes, and sign-in request.
With Better Auth, verify the effective `baseURL` and any custom base path
against the public origin. The documented post.vision examples are
`https://post.vision/api/auth/callback/google` and
`https://post.vision/api/auth/callback/github`. Verify the registered values
against the serving revision before enabling sign-in.

Cross-links: `[[infisical-profile-topology]]` · `[[secret-hygiene]]` · `[[cloudflare-native-provisioning]]` · `[[browser-automation-routing]]`

## Compare declarations by environment

From the reviewed agent-skills checkout, run
`python3 -IB bin/wrangler-oauth-scope.py jsonc < "$CONFIG"` with Python 3.11 or later.
Use `json`, `jsonc` or `toml` to match the file. Supply one authorized configuration at a time.

- Match the repository ID, revision, config path and deployment selector. A null environment means top level. A named environment is a separate scope, even when named default.
- Keep `variables` and `required` separate. These are names only. A declaration does not establish that a credential is present, valid or used. Inspect the runtime and serving bindings separately.
- Treat a failed parse, a missing file or an unreviewed revision as unknown. Never combine partial credentials across environments, files, versions or companies.
- The reader covers the Google, GitHub, AUTH_GOOGLE, AUTH_GITHUB and OAUTH prefixes. Check custom names and generated configuration separately. Keep raw configuration and values out of logs.

## Verify the operator and credential scope

Bind the product to the verified LLC and the organization's approved
provider project, consent brand, and exact Infisical destination. Reuse an
existing OAuth client only when its legal owner, consent settings, environment,
and redirect scope match the reviewed rollout. Keep clients and secrets within
their LLC boundaries. Use a project-scoped client when the reviewed scope or
brand requires it.

Use a distinct machine identity for Google Cloud and Workspace operations.
The Google IAM OAuth client API in this workflow is for Workforce Identity
Federation. Create standard Google web sign-in clients through Google Auth
Platform. Use GitHub Settings to create classic GitHub OAuth Apps.

## Post Vision LLC

- Use dedicated Google and GitHub clients. Run `bin/provision-oauth.sh checklist --domain post.vision` to confirm the callback paths above.
- The legacy helper's wire, set and verify commands do not support this property. Keep the public login flow disabled pending separate approval.
- Store the credentials only in Megabyte Labs → post.vision → Production at the root path. Keep Development and Staging separate.
- Use native sync `cloudflare-workers-post-vision-prod`, connection `post-vision-workers` and Worker `post-vision`. Keep automatic sync and deletion protection on.
- Compare the most recent source change with the successful job and latest attempt. Check the serving Worker revision and encrypted binding names separately.
- A status label, observation time or matching names alone cannot prove delivery. Report unavailable job evidence as unverified. Do not trigger a sync to test it.
- Use the product's `check-cloudflare-readiness.mjs` for a read-only check of the serving version, hold, database and binding inventory.

## Provision through approved interfaces

Use supported APIs or CLIs wherever the provider supports the operation.
For approved console-only operations, use an approved browser session and record the
reusable browser procedure after exact readback. Validate the signed-in
account, project, consent settings and callback before submission. Detect
an existing matching client before creation. Resume from verified readback
after an ambiguous result. Pause at provider-required reauthentication,
consent, or administrator checkpoints. Omit credential fields from
screenshots, OCR output, prompts and evidence.

Store secrets directly through the approved broker with the exact
organization, project, environment and path. Pass credential values by a
private transport or standard input. For initial activation of a Worker without an existing
native sync, verify the installed revision and scope of `install.doctor/scripts/stage-worker-oauth-secrets.mjs`.
Run its draft preflight with the exact account, Worker, serving version,
D1 binding, origin and callback URLs. Provide the approved rollout
reference before staging. Stream the exact OAuth bindings through the
broker on standard input. Verify the version receipt and serving allocation
before handing off for activation. If a provider response is ambiguous,
reconcile the version tag before repeating the operation. Use the
post.vision Cloudflare readiness audit for deployed schema and binding
readback.

## Verify the release

Verify the active Worker revision, required secret names, database
binding and schema, and the provider callback configuration. Use only
the approved dedicated test accounts for end-to-end sign-in. Check OAuth
state, PKCE and transaction expiry, callback and session issuance, renewal,
revocation, and recovery. Confirm console and backend telemetry and keep
the existing rollback path.

Check denied consent, replayed callbacks and cancellation with an approved test account.
Verify that no signed-in state appears and that a clean retry is possible.
Record only the outcome and release identifier. Exclude callback queries,
temporary codes and account details from traces and screenshots.

See the [Google web flow](https://developers.google.com/identity/protocols/oauth2/web-server),
[GitHub OAuth Apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app)
and [Better Auth Google setup](https://www.better-auth.com/docs/authentication/google).

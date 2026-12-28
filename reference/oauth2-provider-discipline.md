# OAuth2 Provider Discipline — implementation reference

Use [the provider rule](../rules/oauth2-provider-discipline.md) with the application's locked SDK versions. Verify supported grants against the registered client.

## Decision tree

- User access follows the authorization code flow with PKCE. Service workloads use a dedicated identity accepted by the destination.
- Keep each resource server's token separate. Never forward user credentials to a different service to substitute for workload authorization.

- For an approved Worker service binding, call the bound service and enforce the application's tenant and action checks at the receiving boundary.

## Provider profiles

- Bitwarden credentials authorize their corresponding Bitwarden API and scope. The local `bitwarden-token-cache.ts` preset is for its documented API, never generic Worker authentication.

- Auth0 client credentials require an authorized machine application and the intended API audience. Confirm the configured tenant domain and granted permissions.

- For Okta management APIs use the organization authorization server, scoped service app, required administrative roles and supported private-key client authentication.
- A custom authorization server for your API has different scope and issuer rules. Do not assume the default server is enabled.

- Use a dedicated confidential app client and resource-server scopes for Cognito client credentials. Keep user flows on a separately configured app client.

- Where Clerk M2M is already deployed, validate the token with its supported SDK and check machine permissions for the requested resource.

## Verification

- Verify the configured issuer, metadata, audience, allowed scope and token authentication method. Never derive the issuer from an untrusted request.
- Before using any helper under `template/utils/`, compare the installed signature and supported grant to these requirements.

- In a synthetic fixture, require a valid scoped token to succeed. Reject inactive credentials, unrelated audiences and wrong tenants. Verify no effect on rejection.
- Exercise cache expiry and concurrent refresh. Confirm separate client scopes never share a cached token. Use `node --test tests/oauth-token-caches.test.mjs` in this checkout.

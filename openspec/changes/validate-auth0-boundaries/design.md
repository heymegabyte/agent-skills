# Separate Auth0 credentials and verify the destination

An API audience is independent of the permission grant. Choose a tenant from trusted
deployment configuration. A hostname parser checks syntax only. It cannot establish who
controls a valid custom hostname. This change deliberately rejects URL-shaped issuer
values, blank machine audiences and malformed PKCE fields.

Register the exact callback for each application. Browser examples assume one pending
login per tab. Native private-use callbacks use the reverse-domain form. HTTP is limited
to the documented local development and loopback examples. Use a fresh transaction if
the browser reports an error or the stored state is missing.

## Verification

All three new tests failed before the change. Ten Node cases and 42 embedded tests
passed with mocked transport. Strict TypeScript checks covered both presets, the shared
helpers and calendar example. Eight calendar cases include per-calendar failure, missing
data, invalid dates and non-success HTTP status. All eight public documentation links
resolved. Both clients imported and exchanged fixture credentials from a clean unpack
of the npm archive. No package was published and no tenant or real account was used.

Confidence is high in the local checks. Tenant configuration, callback registration,
provider consent, CIBA delivery and alarm behavior require separate integration tests.

## Section review

### 05-architecture-and-stack/auth0-token-vault.md

- Lines 1–28. Route delegated account access to the provider vault. [auth0.com](https://auth0.com/docs/secure/tokens/token-vault).
- Lines 29–39. Separate machine credentials from user grants. [auth0.com](https://auth0.com/docs/get-started/authentication-and-authorization-flow/client-credentials-flow/call-your-api-using-the-client-credentials-flow).
- Lines 40–42. Bind the exchange to the confidential API client. [auth0.com](https://auth0.com/docs/secure/tokens/token-vault/access-token-exchange-with-token-vault).
- Lines 43–43. Separate secrets from browser configuration. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 44–44. Append Durable Object migrations. [developers.cloudflare.com](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/).
- Lines 45–47. Keep approval claims out of eventually consistent KV. [developers.cloudflare.com](https://developers.cloudflare.com/kv/concepts/how-kv-works/).
- Lines 48–55. Bind requests to a verified resource and actor. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9700.html).
- Lines 56–65. Use the connected account exchange and recheck consent. [auth0.com](https://auth0.com/docs/secure/tokens/token-vault/access-token-exchange-with-token-vault).
- Lines 66–84. Use the narrow FreeBusy scope and bounded interval. [developers.google.com](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query).
- Lines 85–101. Reject errors inside individual calendars before returning availability. [developers.google.com](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query).
- Lines 102–105. Choose an enrolled channel and bind the exact operation. [auth0.com](https://auth0.com/docs/get-started/authentication-and-authorization-flow/client-initiated-backchannel-authentication-flow).
- Lines 106–107. Respect poll intervals and slow down responses. [openid.net](https://openid.net/specs/openid-client-initiated-backchannel-authentication-core-1_0.html).
- Lines 108–111. Plan for repeated alarms and reconcile uncertain outcomes. [developers.cloudflare.com](https://developers.cloudflare.com/durable-objects/api/alarms/).
- Lines 112–117. Separate local fixture evidence from remote integration. [developers.cloudflare.com](https://developers.cloudflare.com/workers/development-testing/).
- Lines 118–123. Connect the guide to delegation and transport policy. [auth0.com](https://auth0.com/docs/secure/tokens/token-vault).

### template/utils/auth0-domain.ts

- Lines 1–10. Support configured custom hostnames. [auth0.com](https://auth0.com/docs/customize/custom-domains).
- Lines 11–13. Bound label sizes and validate separators. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc1035.html).
- Lines 14–18. Reject alternate numeric addresses and parser normalization. [url.spec.whatwg.org](https://url.spec.whatwg.org/).

### template/utils/auth0-token-cache.ts

- Lines 1–32. Send an API audience and retry only replayable requests. [auth0.com](https://auth0.com/docs/get-started/authentication-and-authorization-flow/client-credentials-flow/call-your-api-using-the-client-credentials-flow).
- Lines 33–73. Keep error metadata free of credentials. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9700.html).
- Lines 74–102. Use the configured hostname as a tenant selector. [auth0.com](https://auth0.com/docs/customize/custom-domains).
- Lines 103–115. Require an explicit audience before constructing the request. [auth0.com](https://auth0.com/docs/get-started/authentication-and-authorization-flow/client-credentials-flow/call-your-api-using-the-client-credentials-flow).
- Lines 116–171. Keep machine token retrieval and invalidation scoped to client configuration. [auth0.com](https://auth0.com/docs/get-started/authentication-and-authorization-flow/client-credentials-flow/call-your-api-using-the-client-credentials-flow).
- Lines 172–338. Exercise cache hits, isolation and failure handling with local fixtures. [vitest.dev](https://vitest.dev/guide/in-source).

### template/utils/oauth2-pkce-cache.ts

- Lines 1–34. Consume one browser login state and reject ambiguous callback parameters. [auth0.com](https://auth0.com/docs/secure/attack-protection/state-parameters).
- Lines 35–77. Document the public client and registered callback. [auth0.com](https://auth0.com/docs/get-started/authentication-and-authorization-flow/authorization-code-flow-with-pkce/call-your-api-using-the-authorization-code-flow-with-pkce).
- Lines 78–132. Separate challenge, verifier and grant inputs. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc7636.html).
- Lines 133–159. Generate a fresh verifier and S256 challenge. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc7636.html).
- Lines 160–189. Configure the public client independently of machine credentials. [auth0.com](https://auth0.com/docs/get-started/authentication-and-authorization-flow/authorization-code-flow-with-pkce/call-your-api-using-the-authorization-code-flow-with-pkce).
- Lines 190–207. Restrict insecure callbacks to loopback and recognize native schemes. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8252.html).
- Lines 208–229. Check the transaction state and challenge before redirect. [auth0.com](https://auth0.com/docs/secure/attack-protection/state-parameters).
- Lines 230–247. Check the verifier before submitting the authorization code. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc7636.html).
- Lines 248–265. Reject empty refresh credentials. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9700.html).
- Lines 266–301. Require a usable bearer response and redact failures. [auth0.com](https://auth0.com/docs/get-started/authentication-and-authorization-flow/authorization-code-flow-with-pkce/call-your-api-using-the-authorization-code-flow-with-pkce).
- Lines 302–313. Encode URL-safe values without padding. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc7636.html).
- Lines 314–425. Use a syntactically valid verifier even in transport failure tests. [vitest.dev](https://vitest.dev/guide/in-source).

### tests/oauth-token-caches.test.mjs

- Lines 1–1. Import the parser for direct boundary checks. [Node tests](https://nodejs.org/api/test.html).
- Lines 123–136. Reject malformed and alternate host forms before fetch. [url.spec.whatwg.org](https://url.spec.whatwg.org/).
- Lines 137–151. Verify custom tenant normalization and explicit machine audience. [auth0.com](https://auth0.com/docs/get-started/authentication-and-authorization-flow/client-credentials-flow/call-your-api-using-the-client-credentials-flow).
- Lines 152–176. Capture requests and verify malformed transactions make no calls. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 177–183. Check host length at the DNS wire limit including label length octets and the root. [RFC 1035](https://www.rfc-editor.org/rfc/rfc1035.html).

### package.json

- Lines 183–186. Ship both presets and the two files they import. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).

### bin/check-package-closure.mjs

- Lines 16–19. Require all four files in the npm archive. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).

### template/utils/index.ts

- Lines 245–246. Re-export the helper for source consumers. [TypeScript modules](https://www.typescriptlang.org/docs/handbook/modules/reference.html).

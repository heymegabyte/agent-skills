# OAuth cache lifecycle

## Section review

### template/utils/auth0-token-cache.ts

- Lines 1–167. Send the target API identifier as audience. [Protocol reference](https://auth0.com/docs/get-started/authentication-and-authorization-flow/client-credentials-flow/call-your-api-using-the-client-credentials-flow).
- Lines 168–334. [In-source tests](https://vitest.dev/guide/in-source) exercise the module with mocked requests. Each fetch needs a fresh readable response.

### template/utils/bitwarden-token-cache.ts

- Lines 1–175. Use the identity endpoint and api scope. [Protocol reference](https://bitwarden.com/help/public-api/).
- Lines 176–352. [In-source tests](https://vitest.dev/guide/in-source) exercise the module with mocked requests. Each fetch needs a fresh readable response.

### template/utils/cognito-token-cache.ts

- Lines 1–182. Keep the user pool endpoint and form credentials with the requested scope. [Protocol reference](https://docs.aws.amazon.com/cognito/latest/developerguide/token-endpoint.html).
- Lines 183–369. [In-source tests](https://vitest.dev/guide/in-source) exercise the module with mocked requests. Each fetch needs a fresh readable response.

### template/utils/oauth2-client-credentials-cache.ts

- Lines 1–325. Keep generic handles independent. Bound each provider registry to 64 recent configurations and reject late results after invalidation. Check expiry from request start and use an undated token once. [Protocol reference](https://www.rfc-editor.org/rfc/rfc6749).
- Keep provider error text out of exceptions. [Guidance](https://www.rfc-editor.org/rfc/rfc9700).
- Reject redirects when posting credentials. [Guidance](https://developers.cloudflare.com/workers/runtime-apis/request/).
- Avoid sharing in-flight requests across Worker contexts. [Guidance](https://developers.cloudflare.com/workers/runtime-apis/context/).
- Lines 326–617. [In-source tests](https://vitest.dev/guide/in-source) exercise the module with mocked requests. Each fetch needs a fresh readable response.

### template/utils/oauth2-pkce-cache.ts

- Lines 1–301. Check exchange and refresh responses before returning bearer tokens. [Protocol reference](https://auth0.com/docs/get-started/authentication-and-authorization-flow/authorization-code-flow-with-pkce/call-your-api-using-the-authorization-code-flow-with-pkce).
- Lines 302–413. [In-source tests](https://vitest.dev/guide/in-source) exercise the module with mocked requests. Each fetch needs a fresh readable response.

### template/utils/okta-token-cache.ts

- Lines 1–189. Authenticate custom server requests with Basic and send scope in the form. [Protocol reference](https://developer.okta.com/docs/guides/implement-grant-type/clientcreds/main/).
- Lines 190–363. [In-source tests](https://vitest.dev/guide/in-source) exercise the module with mocked requests. Each fetch needs a fresh readable response.

### tests/oauth-token-caches.test.mjs

- Lines 1–121. [Node test mocks](https://nodejs.org/api/test.html) isolate request capture, delayed responses and clock changes.

### package.json

- Line 65. Include the regression file in the catalog run. Run embedded Vitest suites separately. Live provider behavior remains untested.

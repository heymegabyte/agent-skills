## Twilio Messaging credential handling

Use a complete key pair when configured. During rotation, reject partial pairs before dispatch even if an OAuth token remains available. Keep Worker authentication separate from upstream credentials. Tests use synthetic values and intercept outbound requests.

### bin/forge-skill-from-openapi.mjs

- Lines 377–490. Limit credential examples to the Messaging origin. [Twilio requests](https://www.twilio.com/docs/usage/requests-to-twilio).
- Lines 648–724. Generate typed client authentication. [Twilio API keys](https://www.twilio.com/docs/iam/api-keys).
- Lines 806–1240. Isolate upstream credentials for each transport and reject redirects. [Fetch redirects](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect).
- Lines 1310–1376. Propagate the resolved server URL to the generator. [OpenAPI servers](https://spec.openapis.org/oas/v3.1.1.html).

### forge-templates/client.ts.tpl

- Lines 1–85. Keep credential selection and redirect handling provider-specific. [Fetch redirects](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect).

### forge-templates/mcp-twilio-auth.ts.tpl

- Lines 1–11. Encode the SID and secret as a Basic pair. [RFC 7617](https://www.rfc-editor.org/rfc/rfc7617.html).

### skills/twilio/client.ts

- Lines 1–328. Send the selected header across all Messaging operations. [Twilio requests](https://www.twilio.com/docs/usage/requests-to-twilio).

### skills/twilio/SKILL.md

- Lines 1–52. Distinguish bearer tokens from API keys. [Twilio OAuth](https://www.twilio.com/docs/iam/oauth-apps/overview).

### bin/gen-mcp-registry.mjs

- Lines 9–42. Generate key pair setup instructions. [Twilio API keys](https://www.twilio.com/docs/iam/api-keys).

### mcp-servers/twilio-hardened-mcp/README.md

- Lines 1–152. Document key setup and rotation without exposing secrets. [Secure credentials](https://www.twilio.com/docs/usage/secure-credentials).

### mcp-servers/twilio-mcp/mcp-server/README.md

- Lines 1–91. Register both environment values together. [Twilio API keys](https://www.twilio.com/docs/iam/api-keys).

### mcp-servers/twilio-mcp/mcp-server/src/index.ts

- Lines 1–31. Validate configured secrets before use. [Twilio API keys](https://www.twilio.com/docs/iam/api-keys).
- Lines 2371–3722. Exercise each of the 58 outgoing requests with Basic authentication and redirects disabled. [Twilio requests](https://www.twilio.com/docs/usage/requests-to-twilio).

### mcp-servers/twilio-hardened-mcp/mcp-server/README.md

- Lines 1–84. Register both environment values together. [Twilio API keys](https://www.twilio.com/docs/iam/api-keys).

### mcp-servers/twilio-hardened-mcp/mcp-server/src/index.ts

- Lines 1–31. Validate configured secrets before use. [Twilio API keys](https://www.twilio.com/docs/iam/api-keys).
- Lines 2371–3954. Exercise each of the 58 outgoing requests with Basic authentication and redirects disabled. [Twilio requests](https://www.twilio.com/docs/usage/requests-to-twilio).

### bin/forge-skill-from-openapi.test.mjs

- Lines 94–184. Verify generated clients with paired keys and bearer tokens. [Twilio requests](https://www.twilio.com/docs/usage/requests-to-twilio).

### tests/mcp-requests.test.mjs

- Lines 1–222. Check exact headers and reject incomplete pairs before fetch. [RFC 7617](https://www.rfc-editor.org/rfc/rfc7617.html).

### tests/mcp-golden.test.mjs

- Lines 171–211. Exercise the explicit access token path in fixture replay. [Twilio OAuth](https://www.twilio.com/docs/iam/oauth-apps/overview).

### tests/mcp-http-results.test.mjs

- Lines 1–55. Isolate response tests from key pair setup. [Twilio OAuth](https://www.twilio.com/docs/iam/oauth-apps/overview).

### tests/recording-server.mjs

- Lines 1–33. Provide the runtime Base64 encoder to isolated handlers. [Node Buffer](https://nodejs.org/api/buffer.html).

### tests/openapi-forge.test.mjs

- Lines 285–301. Distinguish Messaging from unrelated server URLs. [OpenAPI servers](https://spec.openapis.org/oas/v3.1.1.html).

### tests/verify-forged-worker.mjs

- Lines 1–99. Test concurrent authentication modes and incomplete rotation. [Twilio API keys](https://www.twilio.com/docs/iam/api-keys).

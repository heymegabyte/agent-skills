# Verify each Access boundary

The previous MCP example fails strict compilation with TS2724. The published
`@hono/cloudflare-access` 0.4.2 module exports a lowercase factory accepting a team slug
and optional audience. Its source accepts a cookie fallback and optional identity fields.
The examples require the assertion header and distinct audiences. A dedicated Worker
per trust boundary simplifies route coverage at the cost of additional configuration.

## Verification

Extract five Access examples, including the MCP guards, and compile with strict
NodeNext settings, Hono 5.0.4 and jose 6.3.1. Exercise both admin paths, a protected
MCP transport fixture and the job with disposable signed tokens and local JWKS responses.
Check missing identity, expiry, issuer and audience failures and reject non-204 caller results.

All 43 checks passed with four local JWKS fetches. This provides high confidence in the
examples. Dashboard policies, real IdPs, service credentials and provider consent require
deployment-specific tests. No live Access or Auth0 configuration was changed.

## Section review

### 05-architecture-and-stack/cf-zero-trust-access.md

- Lines 1–26. Route the guide to Worker protection and origin verification. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/cloudflare-access/).
- Lines 27–32. Separate interactive and noninteractive policy actions. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/).
- Lines 33–37. Scope the application to approved identities. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/).
- Lines 38–38. Cover the wildcard parent and child routes. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/app-paths/).
- Lines 39–42. Review alternate Worker routes. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).
- Lines 43–45. Manage preview URLs independently. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/previews/).
- Lines 46–49. Verify signed assertions and issuer-bound keys. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/).
- Lines 50–52. Avoid assuming all tokens carry user claims. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/application-token/).
- Lines 53–80. Register the tested header and identity guards before handlers. [hono.dev](https://hono.dev/docs/guides/middleware).
- Lines 81–90. Keep the key resolver outside the request path. [github.com](https://github.com/panva/jose/blob/main/docs/jwks/remote/functions/createRemoteJWKSet.md).
- Lines 91–111. Verify the job audience and required claims. [github.com](https://github.com/panva/jose/blob/main/docs/jwt/verify/functions/jwtVerify.md).
- Lines 112–114. Constrain service identity by policy and client ID. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/application-token/).
- Lines 115–139. Send credentials to the fixed service origin only. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/).
- Lines 140–142. Coordinate credential rotation with secret bindings. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 143–145. Verify IdP group availability. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/).
- Lines 146–147. Test verification failures separately from edge rules. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/).
- Lines 148–149. Distinguish authentication decisions from request logs. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/insights/logs/dashboard-logs/access-authentication-logs/).
- Lines 150–154. Keep authorization controls separate from feature rollout. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/).

### rules/mcp-auth-options.md

- Lines 1–27. Identify the authorization boundary by resource. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/authorization).
- Lines 28–29. Distinguish protected resource metadata from issuer metadata. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9728.html).
- Lines 30–35. Handle HTTP and stdio transport boundaries. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/transports).
- Lines 36–42. Scope launcher permissions and avoid implicit network trust. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/security_best_practices).
- Lines 43–51. Use separate audience and service policies. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/).
- Lines 52–71. Use the published middleware signature and register guards first. [hono.dev](https://hono.dev/docs/guides/middleware).
- Lines 72–77. Distinguish portal and downstream authorization. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/).
- Lines 78–89. Use the validated subject token for delegated access. [auth0.com](https://auth0.com/docs/secure/tokens/token-vault/access-token-exchange-with-token-vault).
- Lines 90–97. Require authenticated bearer transport and error handling. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6750.html).
- Lines 98–108. Select authorization by actor and resource. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/authorization).
- Lines 109–118. Make consequential tool actions reviewable and bind approval to the operation. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/server/tools).
- Lines 119–129. Avoid identity confusion and shared credentials. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/security_best_practices).
- Lines 130–136. Keep related implementation rules under the same authorization model. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/authorization).

### rules/mcp-server-hardening.md

- Lines 125–132. Separate parent trust from exposed network services. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/transports).
- Lines 133–142. Check authorization before dispatch per request. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/authorization).
- Lines 169–169. Test identity rejection in the release checklist. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/).

### reference/mcp-server-hardening.md

- Lines 146–156. Use the configured issuer and key endpoint. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/).
- Lines 157–174. Require human claims and a distinct audience without fallback. [github.com](https://github.com/panva/jose/blob/main/docs/jwt/verify/functions/jwtVerify.md).
- Lines 175–179. Keep protocol authorization independent. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/authorization).

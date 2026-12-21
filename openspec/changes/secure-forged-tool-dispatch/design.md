## Findings and decisions

- Reproduced the false permission and invalid Worker call signature. The SDK's Node adapter requires a Node request and response pair. The Web Standard adapter accepts a Fetch request.
- Use one stateless server and transport per request. Require both bindings, check a supplied origin against the URL, then authenticate. Leave only health public.
- Keep credentials local to each invocation. A shared bearer token is a deployment guard. Tenant access and actor permissions remain application responsibilities.
- Generate the permission decision and rate class from one operation classifier. A custom operation name can hide a business side effect. Review the generated list before use.
- Leave rate limiting and audit writes opt-in. The in-memory limiter loses counters on eviction. Do not advertise durable enforcement until storage and dispatch are integrated.

## Reproduction

- Run `node --test tests/openapi-forge.test.mjs` and `npm run check:mcp-builds`. The second command uses the existing locked SDK and a disposable Worker fixture.
- The fixture intercepts upstream fetch and calls the Worker in memory. It checks status, permission, key separation, rate class and malformed limits.
- In a fresh HTTP output directory install the declared dependencies, run `npm run build` and run `wrangler deploy --dry-run`. No live deployment is needed.

## Source review

### bin/forge-skill-from-openapi.mjs

- Lines 803–834. Treat DELETE as destructive even with a custom name. Split action words at punctuation and case transitions. [HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/DELETE) and [OpenAPI](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 835–897. Require an explicit opt-in before validating or dispatching. Environment values are strings. [Node](https://nodejs.org/api/environment_variables.html) and [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
- Lines 898–961. Read stdio settings from the child environment. [Node](https://nodejs.org/api/process.html#processenv).
- Lines 962–1013. Use per-request bindings in the HTTP server factory. [Workers](https://developers.cloudflare.com/workers/configuration/environment-variables/).
- Lines 1014–1060. Enforce origin and bearer checks before creating the stateless adapter. [MCP transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 1061–1110. Use the verified SDK version range and defer the unconfigured bindings. [SDK](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.29.0/src/server/webStandardStreamableHttp.ts).
- Lines 1111–1173. Explain client setup, exact permission values and inactive integrations. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 1174–1235. Validate numeric budget inputs and assign protected operations the restrictive class. [Workers](https://developers.cloudflare.com/workers/languages/typescript/).

### tests/openapi-forge.test.mjs

- Lines 240–275. Exercise false flags, trimmed tool names, partial matches, wildcard denial and an ordinary read. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
- Lines 276–284. Check transport import, binding isolation and absence of placeholder resources. [Workers](https://developers.cloudflare.com/workers/configuration/environment-variables/).

### tests/recording-server.mjs

- Lines 1–33. Inject synthetic child settings into the isolated fixture. [Node](https://nodejs.org/api/environment_variables.html).

### tests/verify-forged-worker.mjs

- Lines 1–29. Reuse the locked dependency graph and compile the generated entry. [npm](https://docs.npmjs.com/cli/v11/commands/npm-ci).
- Lines 30–48. Exercise local rate limiting and intercept only fixture requests. [Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
- Lines 49–74. Check failure responses and simultaneous credentials through the actual transport. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).

### package.json

- Lines 54–54. Run the offline Worker exercise after the existing isolated builds populate the dependency cache. [npm](https://docs.npmjs.com/cli/v11/commands/npm-ci).

### rules/mcp-server-hardening.md

- Lines 75–87. Require exact permission strings and scoped credentials. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

### reference/mcp-server-hardening.md

- Lines 76–103. Document named permission checks with typed inputs. [Node](https://nodejs.org/api/environment_variables.html).
- Lines 104–112. Distinguish transport authentication from actor authorization. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).

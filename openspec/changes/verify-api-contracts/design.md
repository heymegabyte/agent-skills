# Verified API contracts

The worked example keeps one mounted route tree and derives component definitions from runtime validators. It follows the adapter selection in rules/hono-api.md. The versioned package exports determine the handler name.

An indexed seek with a single lookahead row determines whether to publish a cursor. SQLite enforces the numeric range that JavaScript can represent exactly. The synthetic workspace keeps the fixture independent of production authentication.

## Verification

The four offline checks failed against the original guides and passed after editing. They execute the SQL, pagination, retirement and operation builders. Run them with Node 24 and `node --test tests/api-contracts.test.mjs`.

In a separate disposable package, TypeScript 7 checked the server snippets in strict mode. In-process Hono requests exercised success, conflict, validation, unexpected errors, documentation and UI routes. The generated declarations compiled with the client under TypeScript 5.9.3. The client ran against the same local handlers. No repository dependencies changed.

## Section research

### 05-architecture-and-stack/api-design-and-documentation.md

- Lines 1–8. Scope HTTP behavior and typed Hono routes. [rpc](https://hono.dev/docs/guides/rpc), [http](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 9–17. Separate response conventions from protocol requirements. [statuses](https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml), [http](https://www.rfc-editor.org/rfc/rfc9110.html), [rate](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429).
- Lines 18–26. Accumulate inline types and mount the version once. [rpc](https://hono.dev/docs/guides/rpc), [route](https://hono.dev/docs/api/routing), [middleware](https://hono.dev/docs/guides/middleware), [request](https://hono.dev/docs/middleware/builtin/request-id), [validation](https://hono.dev/docs/guides/validation), [factory](https://hono.dev/docs/helpers/factory).
- Lines 27–30. Explain the limits of a transparent key in a fixed ordering. [paging](https://google.aip.dev/158), [drizzle](https://orm.drizzle.team/docs/guides/cursor-based-pagination).
- Lines 31–40. Bound row identifiers and align the index with the query. [table](https://sqlite.org/stricttables.html), [autoinc](https://sqlite.org/autoinc.html), [query](https://sqlite.org/queryplanner.html).
- Lines 41–64. Bind values, seek beyond the last result and look ahead one row. [d1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [range](https://sqlite.org/rowvalue.html), [safe](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 65–75. Format the two timestamps and link the successor. [deprecation](https://www.rfc-editor.org/rfc/rfc9745.html), [datehdr](https://www.rfc-editor.org/rfc/rfc9651.html), [sunset](https://www.rfc-editor.org/rfc/rfc8594.html), [successor](https://www.rfc-editor.org/rfc/rfc5829.html), [httpdate](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toUTCString).
- Lines 76–79. Check query plans and break timestamp ties. [d1index](https://developers.cloudflare.com/d1/best-practices/use-indexes/), [range](https://sqlite.org/rowvalue.html), [drizzle](https://orm.drizzle.team/docs/guides/cursor-based-pagination).
- Lines 80–86. Handle failures, browser headers and measured limits. [error](https://hono.dev/docs/api/exception), [app](https://hono.dev/docs/api/hono), [cache](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control), [cors](https://hono.dev/docs/middleware/builtin/cors), [service](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
- Lines 87–91. Preserve request bytes and handle repeat deliveries. [hook](https://docs.stripe.com/webhooks), [github](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries).
- Lines 92–97. Schedule transitions and verify both versions. [deprecation](https://www.rfc-editor.org/rfc/rfc9745.html), [sunset](https://www.rfc-editor.org/rfc/rfc8594.html), [mock](https://hono.dev/docs/guides/testing).
- Lines 98–100. Assign ownership of the route and its contract. [rpc](https://hono.dev/docs/guides/rpc), [oas](https://spec.openapis.org/oas/v3.1.0.html).

### 05-architecture-and-stack/openapi-generation.md

- Lines 1–8. Scope the guide to route metadata and OpenAPI 3.1. [oas](https://spec.openapis.org/oas/v3.1.0.html), [honoApi](https://honohub.dev/docs/openapi).
- Lines 9–15. Match exports and dependency peers to the tested versions. [hono16](https://registry.npmjs.org/hono-openapi/1.6.0), [gen92](https://registry.npmjs.org/@asteasolutions/zod-to-openapi/9.2.0), [honoapisrc](https://raw.githubusercontent.com/rhinobase/hono-openapi/main/src/index.ts), [deps](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 16–29. Use reusable response definitions with local schema references. [name](https://raw.githubusercontent.com/rhinobase/hono-openapi/main/src/types.ts), [oas](https://spec.openapis.org/oas/v3.1.0.html).
- Lines 30–53. Declare query parameters, request bodies and distinct responses. [params](https://spec.openapis.org/oas/v3.1.1.html), [http](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 54–68. Compose the selected validation, documentation and UI adapters. [zodv](https://github.com/honojs/middleware/blob/main/packages/zod-validator/README.md), [swagger](https://github.com/honojs/middleware/blob/main/packages/swagger-ui/README.md), [honoapisrc](https://raw.githubusercontent.com/rhinobase/hono-openapi/main/src/index.ts).
- Lines 69–90. Generate named components and check the resulting schema map. [gen](https://github.com/asteasolutions/zod-to-openapi), [zod](https://zod.dev/api), [schemas](https://zod.dev/json-schema).
- Lines 91–116. Validate inputs and responses with explicit statuses. [validation](https://hono.dev/docs/guides/validation), [ctx](https://hono.dev/docs/api/context), [req](https://hono.dev/docs/api/request), [rpc](https://hono.dev/docs/guides/rpc).
- Lines 117–136. Mount once, handle failures and keep docs routes outside the generated operations. [app](https://hono.dev/docs/api/hono), [error](https://hono.dev/docs/api/exception), [honoimpl](https://raw.githubusercontent.com/rhinobase/hono-openapi/main/src/handler.ts), [swagger](https://github.com/honojs/middleware/blob/main/packages/swagger-ui/README.md).
- Lines 137–145. Compare served metadata, references and runtime refinements. [mock](https://hono.dev/docs/guides/testing), [oas](https://spec.openapis.org/oas/v3.1.0.html), [schemas](https://zod.dev/json-schema).
- Lines 146–151. Match security declarations and version boundaries to handlers. [oas](https://spec.openapis.org/oas/v3.1.0.html), [auth](https://www.rfc-editor.org/rfc/rfc6750.html), [route](https://hono.dev/docs/api/routing).
- Lines 152–159. Separate server and generator compiler requirements. [rpc](https://hono.dev/docs/guides/rpc), [codegen](https://openapi-ts.dev/cli), [ts7](https://registry.npmjs.org/openapi-typescript/7.13.0), [deps](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 160–172. Exercise a typed client with injectable transport. [client](https://openapi-ts.dev/openapi-fetch/), [client17](https://registry.npmjs.org/openapi-fetch/0.17.0).

### tests/api-contracts.test.mjs

- Lines 1–16. Read the actual guide examples relative to the test module. [fs](https://nodejs.org/api/fs.html), [modules](https://nodejs.org/api/esm.html), [assert](https://nodejs.org/api/assert.html).
- Lines 17–22. Execute stripped TypeScript without an installed compiler. [ts](https://nodejs.org/api/module.html), [str](https://nodejs.org/api/typescript.html), [modules](https://nodejs.org/api/esm.html).
- Lines 23–51. Exercise workspace filtering, gaps, terminal pages and cleanup. [sqlite](https://nodejs.org/api/sqlite.html), [query](https://sqlite.org/queryplanner.html), [test](https://nodejs.org/api/test.html).
- Lines 52–65. Reject malformed and unsafe numeric values before reading. [assert](https://nodejs.org/api/assert.html), [safe](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 66–74. Check both wire formats and reject invalid schedules. [deprecation](https://www.rfc-editor.org/rfc/rfc9745.html), [sunset](https://www.rfc-editor.org/rfc/rfc8594.html), [datehdr](https://www.rfc-editor.org/rfc/rfc9651.html).
- Lines 75–106. Execute operation metadata and guard adapter selection. [oas](https://spec.openapis.org/oas/v3.1.0.html), [honoapisrc](https://raw.githubusercontent.com/rhinobase/hono-openapi/main/src/index.ts), [gen](https://github.com/asteasolutions/zod-to-openapi), [assert](https://nodejs.org/api/assert.html).

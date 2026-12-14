## Decisions

Use the repository's bundled parser to separate TypeScript syntax from strings and comments. The source checkout supplies the tests. A static call inside a test callback indicates test presence only. Scope analysis, indirect invocation and runtime behavior require independent execution. The parent catalog runs the real suites.

The previous command reported nine errors before the idempotency change. After review all fourteen utility modules passed with one advisory for the Zod dependency. The added idempotency examples are tracked with their original file and updated line ranges under verify-idempotency-helpers.

## Section review

### bin/validate-template-utils.mjs

- Lines 1–19. Parse ESM TypeScript using existing [Babel parser options](https://babeljs.io/docs/babel-parser). Include the filename on malformed syntax.
- Lines 20–37. Traverse [Babel nodes](https://babeljs.io/docs/babel-types) and identify direct invocation without executing source.
- Lines 38–57. Find source suites with [directory reads](https://nodejs.org/api/fs.html). Check direct [ES imports](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import).
- Lines 58–79. Match local names and [Node test registrations](https://nodejs.org/api/test.html) with callable bodies. Ignore type-only imports and static skipped registrations.
- Lines 80–89. Recognize the [Vitest metadata guard](https://vitest.dev/guide/in-source.html) and typed aliases.
- Lines 90–115. Require leading [module documentation](https://jsdoc.app/tags-module) and adjacent [example tags](https://jsdoc.app/tags-example).
- Lines 116–137. Inspect imports, [named exports](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/export), [environment reads](https://developers.cloudflare.com/workers/configuration/environment-variables/) and explicit [errors](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/name).
- Lines 138–151. Reject empty sources and sort eligible modules before reading. [Node filesystem](https://nodejs.org/api/fs.html)
- Lines 152–168. Reject unknown switches, preserve advisory mode and retain buffered diagnostics through [exitCode](https://nodejs.org/api/process.html). Guard CLI execution using [ESM metadata](https://nodejs.org/api/esm.html).

### tests/template-validation.test.mjs

- Lines 1–30. Build disposable projects and remove only fixture directories through [Node test cleanup](https://nodejs.org/api/test.html).
- Lines 31–46. Check the real checkout and fixtures with skipped, unused, guarded and direct cases. [Node registrations](https://nodejs.org/api/test.html) [Vitest](https://vitest.dev/guide/in-source.html)
- Lines 47–59. Differentiate actual declarations, expressions and comments using the [Babel syntax model](https://babeljs.io/docs/babel-types).
- Lines 60–71. Exercise empty and malformed files and wrong switches with [Node assertions](https://nodejs.org/api/assert.html).

### reference/template-utility-conventions.md

- Lines 1–21. Replace duplicate validator code with the real command and [Node](https://nodejs.org/api/test.html) and [Vitest](https://vitest.dev/guide/in-source.html) authoring patterns.
- Lines 22–27. Explain explicit [Worker bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/) and [module syntax](https://nodejs.org/api/esm.html).
- Lines 28–52. Provide concrete [JSDoc examples](https://jsdoc.app/tags-example) and an [erasable](https://www.typescriptlang.org/tsconfig/erasableSyntaxOnly.html) error subclass.
- Lines 53–57. Document scope and [CLI exit semantics](https://nodejs.org/api/process.html).

### template/utils/mcp-error-response.ts

- Lines 1–24. Document the module and verify the text envelope against [MCP tool results](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 25–52. Show a serializable result and check serialization failures. [JSON.stringify](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify)
- Lines 53–66. Show status and transport failure calls with public error text. [Response status](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok)
- Lines 67–98. Add examples using public validation reasons and explicit byte limits. [MCP errors](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)
- Lines 99–120. Show a bounded [JSON response](https://developer.mozilla.org/en-US/docs/Web/API/Response/json_static). Preserve no-body handling for [204](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/204) and [205](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/205).
- Lines 121–151. Verify existing [stream reads](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read), [lock release](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/releaseLock) and [fatal decoding](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal) against the tool outcome suite. No behavior changes.

### template/utils/oauth2-pkce-cache.ts

- Lines 46–49. Add a status-only [JSDoc example](https://jsdoc.app/tags-example) for the existing class. Only the class documentation was reviewed or changed here.

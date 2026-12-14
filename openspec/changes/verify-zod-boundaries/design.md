## Decisions

The helper targets classic Zod. Native Node 24 rejected constructor parameter properties and strict TypeScript reported missing Vitest globals. Use erasable fields, genuine custom issues and the public parser API. Leave synchronous helpers synchronous. Preserve selected-key null semantics and all repeated values. A scalar schema rejects ambiguous repeated keys.

Runtime fixtures use Zod 3.25.76 and the 4.0.0 classic entry it includes. Strict TypeScript 7.0.2 with erasable syntax checked both declaration sets, including transformed outputs. No deployed Worker or account is required.

## Section review

### template/utils/zod-validate.ts

- Lines 1–17. Import the actual error constructor and use type-only schema imports. [Zod library authors](https://zod.dev/library-authors) [Node TypeScript](https://nodejs.org/api/typescript.html)
- Lines 18–46. Replace non-erasable parameter properties and retain the original issue as a cause. Keep user-facing errors generic. [TypeScript](https://www.typescriptlang.org/tsconfig/erasableSyntaxOnly.html) [Error cause](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause) [HTTP problem details](https://www.rfc-editor.org/rfc/rfc9457.html)
- Lines 47–67. Preserve response diagnostics without copying arbitrary messages. [Zod error customization](https://zod.dev/error-customization)
- Lines 68–96. Bound environment field labels and retain typed issues. [Cloudflare bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/) [Zod error formatting](https://zod.dev/error-formatting)
- Lines 97–127. Retain the discriminated result and document optional logging and selected query keys. [TypeScript narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html) [URLSearchParams.get](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/get)
- Lines 128–152. Avoid private schema internals and preserve ordered query values. [Zod migration](https://zod.dev/v4/changelog) [All values](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/getAll) [Iteration](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/entries) [Object creation](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/fromEntries)
- Lines 153–185. Parse synchronously and log only issue counts when requested. [Zod 3](https://v3.zod.dev/) [Logging practices](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- Lines 186–218. Keep method routing explicit and handle supplied bodies for additional methods. [Request body](https://developer.mozilla.org/en-US/docs/Web/API/Request/body) [Worker request](https://developers.cloudflare.com/workers/runtime-apis/request/) [HTTP methods](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods)
- Lines 219–244. Distinguish unreadable and malformed JSON. Construct a genuine Zod error and await asynchronous validation. [Request JSON](https://developer.mozilla.org/en-US/docs/Web/API/Request/json) [Zod issues](https://zod.dev/packages/core) [Async parsing](https://zod.dev/basics)
- Lines 245–273. Return the transformed schema output before serialization. [Zod API](https://zod.dev/api)
- Lines 274–313. Validate environment parameters as received by the handler. [Worker fetch handler](https://developers.cloudflare.com/workers/runtime-apis/handlers/fetch/)
- Lines 314–365. Keep in-source tests independent of ambient declarations. Remove silent skips if the dependency is missing. [Vitest](https://vitest.dev/guide/in-source.html)
- Lines 366–409. Keep local request examples with real JSON and query inputs. [Request JSON](https://developer.mozilla.org/en-US/docs/Web/API/Request/json)
- Lines 410–459. Assert mandatory validation failures and check the environment path. [Zod basic validation](https://zod.dev/basics) [Vitest in-source tests](https://vitest.dev/guide/in-source.html)

### tests/zod-boundaries.test.mjs

- Lines 1–25. Load the original template in native Node and scope the dependency resolution hook to each major under test. [Module hooks](https://nodejs.org/api/module.html) [Node test runner](https://nodejs.org/api/test.html)
- Lines 26–42. Exercise inferred output and asynchronous transforms through real requests. [Parsing](https://zod.dev/basics)
- Lines 43–58. Verify real error identity and source classification for missing, malformed and consumed bodies. [Request exceptions](https://developer.mozilla.org/en-US/docs/Web/API/Request/json) [Assertions](https://nodejs.org/api/assert.html)
- Lines 59–72. Check ordered repeated values, blank keys and missing selections. [Query values](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/getAll)
- Lines 73–106. Capture console calls and verify message boundaries for each wrapper while retaining trusted diagnostics. [Test mocks](https://nodejs.org/api/test.html) [Logging practices](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

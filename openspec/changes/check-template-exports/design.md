# Template utility entry point

The direct provider registry import worked but its entry point binding was absent.
The validator now checks explicit public names, source paths and type markers without running modules.
An independent runtime test loads the real checkout and compares all 69 values across 14 modules.
The static check covers direct declarations and local export lists. It leaves transitive forwarding to the defining module.
The installed parser provides syntax information only. Consumer builds still need their own type checking and dependencies.

## Section review

### template/utils/index.ts

- Lines 1–16. Use relative TypeScript paths in the examples. The complete entry point resolves Zod at runtime. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 17–27. Preserve the four redaction and hashing APIs without implying that logs are automatically safe. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 28–46. Expose retry decisions and circuit state separately. A retry remains subject to request semantics. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 47–60. Keep normalization and slug validation separately callable. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize).
- Lines 61–76. Preserve human formatting options as a type alongside runtime formatters. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat).
- Lines 77–96. Keep request, response and environment errors available with boundary helpers. [zod.dev](https://zod.dev/basics).
- Lines 97–107. Distinguish the Deprecation field from the Sunset field in the section label. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9745).
- Lines 108–112. Retain the dedicated deprecation context alias for the header helper. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8594).
- Lines 113–126. Keep the Bitwarden wrapper distinct from the generic credentials cache. [bitwarden.com](https://bitwarden.com/help/api/).
- Lines 127–141. Restore createProviderRegistry next to the generic credentials cache and retain its options and cache types. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6749).
- Lines 142–155. Verify the Auth0 error alias and token operations against their wrapper. [auth0.com](https://auth0.com/docs/get-started/authentication-and-authorization-flow/client-credentials-flow).
- Lines 156–169. Verify the Okta wrapper independently of the similarly named provider exports. [developer.okta.com](https://developer.okta.com/docs/guides/implement-grant-type/clientcreds/main/).
- Lines 170–183. Retain Cognito options as type-only and expose its runtime invalidator. [docs.aws.amazon.com](https://docs.aws.amazon.com/cognito/latest/developerguide/token-endpoint.html).
- Lines 184–201. Keep authorization code helpers separate from the service credential flow. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9700).
- Lines 202–219. Preserve all six MCP helpers and three type-only result shapes. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 220–238. Keep both UUID versions and their validators alongside key helpers. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9562).
- Lines 239–244. Retain the idempotency context alias. KV consistency limits remain relevant to deduplication. [developers.cloudflare.com](https://developers.cloudflare.com/kv/concepts/how-kv-works/).

### bin/validate-template-utils.mjs

- Lines 1–19. Parse each TypeScript module once and retain location diagnostics. [babeljs.io](https://babeljs.io/docs/babel-parser).
- Lines 20–39. Visit expression nodes to identify call sites. [babeljs.io](https://babeljs.io/docs/babel-types).
- Lines 40–79. Recognize named utility imports used by standalone test callbacks. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 80–89. Locate the Vitest metadata guard separately from the entry point. [vitest.dev](https://vitest.dev/guide/in-source.html).
- Lines 90–119. Reuse parsed comments and declarations in the existing documentation checks. [babeljs.io](https://babeljs.io/docs/babel-types).
- Lines 120–136. Keep source dependency and default export checks in place. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/export).
- Lines 137–163. Build expected public names from declarations and local export lists with explicit context aliases. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/modules/reference.html).
- Lines 164–186. Match named re-exports by path, original name, public name and type status. Reject executable statements. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/modules.html).
- Lines 187–211. Read the entry point separately and report a missing file through V9. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 212–228. Preserve CLI reporting and strict mode errors. [nodejs.org](https://nodejs.org/api/cli.html).

### tests/template-validation.test.mjs

- Lines 1–31. Give each temporary project a configurable entry point and explicit cleanup. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 32–47. Keep both standalone and in-source test fixtures. [vitest.dev](https://vitest.dev/guide/in-source.html).
- Lines 48–60. A new undocumented declaration now also reports a missing public export. [babeljs.io](https://babeljs.io/docs/babel-types).
- Lines 61–73. Keep malformed source and unsupported switch controls. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 74–89. Load real module namespaces for runtime identity and compare the full public name set. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import).
- Lines 90–104. Require V9 for missing, wildcard, renamed, mistyped, foreign and executable entry points. [nodejs.org](https://nodejs.org/api/assert.html).

### reference/template-utility-conventions.md

- Lines 1–21. Separate static presence checks from actual test execution. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 22–27. Preserve the dependency warning for Zod consumers. [zod.dev](https://zod.dev/basics).
- Lines 28–52. Keep the typed error example compatible with runtime type stripping. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 53–60. Specify exact paths, both collision aliases, type-only markers and forwarding scope. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/modules/reference.html).
- Lines 61–65. Distinguish the dedicated entry point pass from utility selection and exit behavior. [nodejs.org](https://nodejs.org/api/cli.html).

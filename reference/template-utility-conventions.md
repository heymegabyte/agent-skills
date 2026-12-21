# Template utility conventions

Run `node bin/validate-template-utils.mjs --ci` from the source checkout with the locked dependencies installed. The validator parses TypeScript without running the source. Run each test suite separately.

## Test presence

- V1 accepts a top-level `if (import.meta.vitest)` block containing an `it` or `test` call. A direct local alias of the Vitest property is supported.
- For [Vitest in-source tests](https://vitest.dev/guide/in-source.html), configure `includeSource` and the Vitest import metadata types. Keep test code outside production builds.
- Alternatively, use `tests/*.test.mjs`, `tests/*.test.js` or `tests/*.test.ts` with a direct named utility import and a top-level [Node test](https://nodejs.org/api/test.html).
- The callback must call an imported utility or construct an imported class. Run the suite to verify assertions, dependency resolution and actual execution.

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { mcpOk } from '../template/utils/mcp-error-response.ts';

test('empty results succeed', () => {
  assert.equal(mcpOk([]).isError, false);
});
```

## Dependencies and environment

- V2 accepts relative paths, `node:` and `cloudflare:` imports. Zod is an allowed warning. Consumers of Zod helpers must install a compatible version.
- V5 requires explicit bindings. Avoid direct `process.env` access and pass the smallest environment interface the function needs.
- V6 requires ESM imports. V8 requires named exports. Keep the barrel in `template/utils/index.ts` aligned with the public API.

## Documentation and errors

- V3 requires a file-level JSDoc `@module` tag. V4 requires an adjacent `@example` on exported function, variable and class declarations.
- Add parameters, return values and failure conditions where they clarify the contract. Keep examples executable with synthetic data.
- V7 requires a typed error for explicit failures. Use erasable TypeScript syntax for modules loaded directly by Node.

```ts
/** @module limits */

/** An out-of-range batch size.
 * @example new LimitError("Batch size must be positive")
 */
export class LimitError extends Error {}

/** Validate the configured batch size.
 * @example batchSize({ BATCH_SIZE: "10" })
 * @throws {LimitError} If the binding is not a positive integer.
 */
export function batchSize(env: { BATCH_SIZE: string }): number {
  const size = Number(env.BATCH_SIZE);
  if (!Number.isSafeInteger(size) || size < 1) throw new LimitError("Invalid batch size");
  return size;
}
```

## Public entry point

- V9 checks `template/utils/index.ts` separately. Re-export each direct public declaration or local named export once from its exact relative `.ts` path.
- Mark types with `export type` or inline `type`. Use `DeprecationHonoContextLike` and `IdempotencyHonoContextLike` for the two context interfaces.
- Keep forwarding exports such as the provider wrappers' `OAuth2TokenCache` in their original module at the entry point.
- Avoid wildcard exports and executable statements in the entry point. Install Zod for the complete entry point or import individual modules with their dependencies.
- Run `node --test tests/template-validation.test.mjs` to check runtime export identities separately. The static validator does not follow transitive re-exports.

## Scope and exits

- Scan direct `.ts` utility files. Exclude declaration files and test or spec siblings.
- Missing or empty inputs, syntax failures and unsupported flags fail the command. Report mode lists convention findings. CI exits 1 for errors and accepts warnings.
- Static checks recognize common syntax. They do not prove execution, semantic coverage, type safety or Worker compatibility.

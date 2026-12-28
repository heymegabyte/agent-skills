# Scoped graph and compiler evidence

## Decision

Keep valid candidates from partial results. Check the selected file, counters, row metrics and paging flags independently. Resolve the compiler in the analyzed checkout at runtime, since the package cannot statically select a consumer's compiler.

## Section research

### bin/context-graph-hotspots.ts

- Lines 1–5. Use a checkout-specific CommonJS loader for the optional compiler. [Node modules](https://nodejs.org/api/module.html).
- Lines 6–14. Model unverified fields as unknown until checked. [TypeScript narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 15–25. Require column and group arrays before indexing. [ECMAScript arrays](https://tc39.es/ecma262/multipage/indexed-collections.html).
- Lines 26–33. Compare first and last indexes to reject missing or duplicate metric names. [ECMAScript arrays](https://tc39.es/ecma262/multipage/indexed-collections.html).
- Lines 34–41. Limit graph evidence to the requested source file and flag mixed results. [Codebase Memory](https://github.com/DeusData/codebase-memory-mcp).
- Lines 42–54. Count only nonnegative safe integers with a valid symbol and label. [ECMAScript numbers](https://tc39.es/ecma262/multipage/numbers-and-dates.html).
- Lines 55–63. Retain matching functions and methods and sort by descending incoming edges. [ECMAScript arrays](https://tc39.es/ecma262/multipage/indexed-collections.html).
- Lines 64–77. Keep source decisions independent and reconcile counts and pagination before asserting completeness. [Codebase Memory](https://github.com/DeusData/codebase-memory-mcp).
- Lines 78–87. Resolve the project package path even for relative checkout roots. [Node paths](https://nodejs.org/api/path.html).
- Lines 88–96. Resolve an explicit or default compiler to an absolute filename before loading it. [Node resolution](https://nodejs.org/api/modules.html).
- Lines 97–98. Return unknown for source parse errors. [Compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API).
- Lines 99–114. Separate statement and operator membership checks. [ECMAScript sets](https://tc39.es/ecma262/multipage/keyed-collections.html).
- Lines 115–127. Visit syntax children and count only selected decision kinds. [Compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API).

### tests/context-hotspots.test.mjs

- Lines 1–7. Run the production functions directly in the Node test runner. [Node test](https://nodejs.org/api/test.html).
- Lines 8–23. Exercise reordered graph columns and an independent source measurement. [Codebase Memory](https://github.com/DeusData/codebase-memory-mcp).
- Lines 24–36. Check the full report including equal incoming counts and null source status. [Node assertions](https://nodejs.org/api/assert.html).
- Lines 37–46. Require errors for omitted and repeated metric headers. [Node assertions](https://nodejs.org/api/assert.html).
- Lines 47–60. Verify partial tables preserve valid candidates without claiming completeness. [Node assertions](https://nodejs.org/api/assert.html).
- Lines 61–75. Exercise unsafe integers, negative values, coercible strings and missing cells. [ECMAScript numbers](https://tc39.es/ecma262/multipage/numbers-and-dates.html).
- Lines 76–81. Create a temporary project with cleanup registered before writing the compiler. [Node filesystem](https://nodejs.org/api/fs.html).
- Lines 82–90. Model syntax children, operators and parser diagnostics in an isolated fixture. [Compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API).
- Lines 91–98. Verify relative checkout resolution, compiler override, parse errors and missing explicit paths. [Node resolution](https://nodejs.org/api/modules.html).

## Verification

Four regressions reproduced before the fix. The five new tests and the existing hotspot test pass. TypeScript 6.0.3 measured 35 decisions in the updated module and returned unknown on invalid syntax. The [Deno dry run](https://docs.deno.com/runtime/reference/cli/publish/) retained this file without a warning for its compiler loader. The compiler remains a runtime dependency of the analyzed checkout. Graph coverage here uses fixtures.

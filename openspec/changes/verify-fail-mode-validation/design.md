# Verify fail-mode validation

Four fixture failures exposed invalid success reports, misplaced edits, missed direct paths and unresolved prompts. Keep the CLI offline and the two existing diagnostic IDs stable.

## Section research

### bin/validate-fail-mode.mjs

- Lines 1–21. Document the change in exception behavior and load the existing parser dependency. [zod](https://zod.dev/basics), [parser](https://babeljs.io/docs/babel-parser).
- Lines 22–29. Serialize one complete record per line for CI. [ndjson](https://github.com/ndjson/ndjson-spec), [process](https://nodejs.org/api/process.html).
- Lines 30–44. Walk optional directories with file type metadata and skip symbolic links. [fs](https://nodejs.org/api/fs.html), [errors](https://nodejs.org/api/errors.html).
- Lines 45–59. Filter by basename at any depth and sort for repeatable results. [path](https://nodejs.org/api/path.html), [fs](https://nodejs.org/api/fs.html).
- Lines 60–79. Parse TS and TSX separately and use original source locations for diagnostics. [parser](https://babeljs.io/docs/babel-parser), [node](https://babeljs.io/docs/babel-types).
- Lines 80–92. Restrict edits to standalone member calls so consumers retain their existing result shape. [zod](https://zod.dev/basics), [optional](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining), [eslint](https://eslint.org/docs/latest/extend/custom-rules).
- Lines 93–113. Track numeric literals within catch returns, stopping at nested function boundaries. [node](https://babeljs.io/docs/babel-types), [try](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch).
- Lines 114–126. Check the original source before applying ordered, non-overlapping property edits. [fs](https://nodejs.org/api/fs.html), [eslint](https://eslint.org/docs/latest/extend/custom-rules).
- Lines 127–137. Treat closure without a response as a declined confirmation. [readline](https://nodejs.org/api/readline.html).
- Lines 138–149. Count emitted findings and preserve the exit status contract. [ndjson](https://github.com/ndjson/ndjson-spec), [process](https://nodejs.org/api/process.html).
- Lines 150–163. Reject unknown flags and invalid roots before reporting skipped targets. [cli](https://nodejs.org/api/util.html), [fs](https://nodejs.org/api/fs.html).
- Lines 164–193. Use one edit plan for preview and write, then parse the selected files again. [eslint](https://eslint.org/docs/latest/extend/custom-rules), [parser](https://babeljs.io/docs/babel-parser).
- Lines 194–199. Set exit status without truncating buffered output. [process](https://nodejs.org/api/process.html).

### tests/fail-mode-validation.test.mjs

- Lines 1–30. Run isolated subprocesses with a timeout and remove temporary fixtures after each test. [child](https://nodejs.org/api/child_process.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [fs](https://nodejs.org/api/fs.html).
- Lines 31–44. Distinguish skipped directories from invalid roots and malformed TypeScript. [errors](https://nodejs.org/api/errors.html), [parser](https://babeljs.io/docs/babel-parser).
- Lines 45–57. Cover direct and nested filenames, ordinary unrelated files and symbolic links. [fs](https://nodejs.org/api/fs.html), [path](https://nodejs.org/api/path.html).
- Lines 58–81. Assert that preview and write counts agree, preserving optional calls and result consumers. [assert](https://nodejs.org/api/assert.html), [zod](https://zod.dev/basics), [optional](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining).
- Lines 82–93. Check closed input, a successful CI rewrite and JSX text preservation. [readline](https://nodejs.org/api/readline.html), [parser](https://babeljs.io/docs/babel-parser).
- Lines 94–102. Parse every line of a large report and assert the final count. [ndjson](https://github.com/ndjson/ndjson-spec), [process](https://nodejs.org/api/process.html).
- Lines 103–117. Separate comments and string content from numeric literals in return expressions. [node](https://babeljs.io/docs/babel-types), [try](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch).

## Limits

- These syntax checks neither resolve schema types nor establish the HTTP status returned at runtime. The numeric literal check can flag unrelated data.
- Review the exception mapping before applying a fix. Files are checked for changes before each write, with no transaction across files.

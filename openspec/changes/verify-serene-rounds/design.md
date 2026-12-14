# Round evidence and decisions

- Extract literal IDs, scores and line ranges from revision 22b63504 with the [TypeScript parser](https://babeljs.io/docs/babel-parser). Keep the full record in Git.
- Pin the index using [SHA-256](https://nodejs.org/api/crypto.html#cryptocreatehashalgorithm-options). This binds bytes only, consistent with [artifact identity checks](https://slsa.dev/spec/v1.1/verifying-artifacts).
- Use [file URLs](https://nodejs.org/api/fs.html#fsreadfilesyncpath-options) for bundled data and [strict arguments](https://nodejs.org/api/util.html#utilparseargsconfig) for both commands.
- Check [array length](https://json-schema.org/understanding-json-schema/reference/array) and ID uniqueness separately. Compare hundredths before [display rounding](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed).
- Report invalid requests through [exitCode](https://nodejs.org/api/process.html#processexitcode). Exercise both entry points with [Node tests](https://nodejs.org/api/test.html).
- No generic production adapter can establish all postconditions. Trusted owners provide fresh observations, permission checks and verification callbacks.
- Mixed batches retain individually qualified work. Stop after two distinct audits without qualifiers or return a bounded incomplete result.

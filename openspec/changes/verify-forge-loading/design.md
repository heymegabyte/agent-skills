# OpenAPI input and compiled client loading

- Separate optional discovery from module initialization. An available module that cannot execute must surface its own error.
- Keep the existing compatibility contract for block YAML and JSON-shaped input. Use an isolated output root for each CommonJS compilation.

## Review evidence

### bin/forge-skill-from-openapi.mjs

- Lines 1–23. Separate parser resolution from initialization. [nodejs.org](https://nodejs.org/api/module.html).
- Lines 64–82. Reject malformed UTF-8 before parsing. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 83–98. Retain block YAML support after JSON parsing fails. [github.com](https://github.com/nodeca/js-yaml).
- Lines 99–110. Surface errors in dependencies of an installed parser. [nodejs.org](https://nodejs.org/api/module.html).
- Lines 111–132. Use the global package root after checking the managed installation. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-root).

### bin/forge-skill-from-openapi.test.mjs

- Lines 1–20. Load compiled CommonJS fixtures through require. [www.typescriptlang.org](https://www.typescriptlang.org/tsconfig/module.html).
- Lines 21–72. Check references against the source document. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 73–184. Preserve the operation inventory. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 185–253. Verify request and response media. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 254–271. Test YAML and slug generation. [github.com](https://github.com/nodeca/js-yaml).
- Lines 272–300. Verify nullable values and calendar fixtures. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 301–333. Check generated schema descriptions and model references. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).

### tests/forge-loading.test.mjs

- Lines 1–35. Isolate parser packages per test. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 36–63. Replace fetch with controlled responses. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 64–82. Cover malformed bytes and BOM handling. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 83–98. Preserve transitive failures. [nodejs.org](https://nodejs.org/api/module.html).
- Lines 99–115. Test managed and npm global discovery. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-root).
- Lines 116–131. Verify local precedence and incompatible exports. [nodejs.org](https://nodejs.org/api/module.html).

### package.json

- Lines 63–63. Include the four regression suites in the catalog checks. [nodejs.org](https://nodejs.org/api/test.html).

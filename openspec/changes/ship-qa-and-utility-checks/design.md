## Decisions

Node rejected a TypeScript dependency in a temporary node_modules path. Reuse the existing narrow hook for the single schema source. Exercise both consumers in a real offline npm installation and compare the reviewed files to their unpacked bytes. The package ships selected TypeScript source templates for copying into a consumer, with Zod supplied by that consumer.

## Section review

### bin/lib/schema-instance.mjs

- Lines 1–7. Limit TypeScript stripping to the schema helper and remove the hook after import. [Node module hooks](https://nodejs.org/api/module.html) [Package resolution](https://nodejs.org/api/packages.html)

### bin/check-theme-tools-skill-integration.mjs

- Lines 7–7. Use the same loader for the existing map checker. [Node module hooks](https://nodejs.org/api/module.html)

### bin/lib/check-installed-hydration.mjs

- Lines 30–36. Check actual installed commands and require a structured rejection of the empty template. [Package resolution](https://nodejs.org/api/packages.html) [Strict assertions](https://nodejs.org/api/assert.html)

### bin/check-package-closure.mjs

- Lines 87–91. Require reviewed utilities, guides and QA assets in package comparisons. [npm files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [Node files](https://nodejs.org/api/fs.html)

### template/utils/index.ts

- Lines 221–243. Re-export generation and validation functions for v4 and v7 from the source barrel. [TypeScript exports](https://www.typescriptlang.org/docs/handbook/modules/reference.html) [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html)

### package.json

- Lines 61–61. Run template validation and the evidence, trace, Zod and idempotency tests with the catalog. [npm scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts/) [Node tests](https://nodejs.org/api/test.html)
- Lines 171–175. Publish the two source helpers alongside existing templates and conventions. [npm files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [Zod versioning](https://zod.dev/v4/versioning)

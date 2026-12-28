## Selected records

### schemas/mcp-inventory.schema.json

- Lines 1–28 define one closed envelope, stable IDs, the selected namespace and meaningful text. Check [object closure](https://json-schema.org/understanding-json-schema/reference/object), [string patterns](https://json-schema.org/understanding-json-schema/reference/string) and [local references](https://json-schema.org/draft/2020-12/json-schema-core).
- Lines 29–55 identify metadata and versioned provenance. The [MCP Registry](https://modelcontextprotocol.io/registry/about) publishes metadata. A source reference may be a release tag or revision, so [semantic version syntax](https://semver.org/) alone cannot identify all inputs.
- Lines 56–107 distinguish [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), installation, authentication, update policy and [connection lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle). Preserve the existing legacy labels and explicit uncertainties.
- Lines 108–160 describe tasks, acceptance, [tool results](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [timestamps](https://www.rfc-editor.org/rfc/rfc3339) and resolution notes. A listing or controlled fixture cannot prove execution.
- Lines 161–211 connect record fields to the definitions. [Array uniqueness](https://json-schema.org/draft/2020-12/json-schema-validation) compares whole elements, so the compiler must also check stable IDs and task coverage.

### bin/mcp-inventory-compiler.ts

- Lines 1–52 define records and keep external input [unknown](https://www.typescriptlang.org/docs/handbook/2/functions.html) until validation. Scope and requirement ownership are local delivery rules.
- Lines 53–72 compare [offset timestamps](https://www.rfc-editor.org/rfc/rfc3339) using [Date.parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse) for the whole second and normalized fractional digits for finer precision. Tied failures and unverified observations prevent a positive verdict.
- Lines 73–116 check unresolved facts and current prerequisites. Compare task and evidence IDs with [sets](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) and require each declared requirement to have a task.
- Lines 117–153 check the [bundled schema](https://nodejs.org/api/fs.html) before any additional caller constraints. The local validator implements a subset of JSON Schema. Use a [snapshot](https://nodejs.org/api/globals.html) to prevent input edits changing the compiled result.

### fixtures/mcp-catalog/inventory-positive.json

- Lines 1–69 model a selected, listed and verified synthetic local fixture. The example shows transport, provenance, [execution](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), task and receipt fields.
- Lines 70–166 model a second selected fixture with incomplete evidence. Its task now covers both requirements. Preserve all six resolution notes and distinguish [connection](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) from execution.

### fixtures/mcp-catalog/inventory-negative-mutations.json

- Lines 1–48 remove required sections, prerequisites or live evidence. Lines 49–92 exercise version, blank text, additional fields, pending scope, contradictory uncertainty and uncovered work. Compare [Draft 2020-12 validation](https://python-jsonschema.readthedocs.io/en/stable/validate/) with local semantic checks.

### tests/mcp-inventory-compiler.test.ts

- Lines 1–61 check fixture loading, mutation, coverage and cardinality. Lines 62–131 exercise selection, [snapshot isolation](https://nodejs.org/api/globals.html), duplicate IDs, time ordering and cross-record requirement ownership.
- Five regression groups failed before the initial fixes. A follow-up showed the same unique requirement could belong to two selected records. Include reversed ordering as a control.

## External boundary

- bin/openspec-delivery-trace.ts lines 34–38 and tests/delivery-trace-docs.test.ts lines 1–47 verify the [exit status](https://nodejs.org/api/process.html) for missing or invalid versions and extra fields. Use [test cleanup](https://nodejs.org/api/test.html) for disposable bundles.
- control-plane/DELIVERY-TRACE.md lines 58 onward explain the stricter version 1 checks. The CLI validates exactly what the author supplied. The library can add version 1 to a draft.
- These checks establish consistency of supplied records. They cannot authenticate evidence, determine whether it describes the current remote version or establish a live integration.

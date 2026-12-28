# Bind evidence to compiled tasks

## Decision

Treat each batch as one update. Validate the incoming ledger, reject unknown and repeated task IDs, then validate the staged result before reading nested fields for completion. Evidence updates may describe outcomes. Changing release or production applicability requires a new scope.

A structured copy preserves the exact validated snapshot even when a caller reuses its inputs. This only validates submitted observations. Checking remote state remains the caller's responsibility.

## Section research

### bin/openspec-delivery-compiler.ts

- Lines 1–7. Keep filesystem imports at runtime and erase the compiler contracts. [TypeScript](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 8–25. Model scenarios, evidence expectations and optional authoring fields separately from observed outcomes. [Object types](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 26–38. Optional update fields distinguish retained state from replacement. Check runtime input independently. [JSON objects](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 39–46. Map applicable catalog capabilities into observable requirements. Tool descriptions alone cannot establish outcomes. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 47–55. Each generated task names its verification target and expected evidence. [OpenSpec](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md).
- Lines 56–61. The epoch is a pending sentinel. The timestamp alone proves no observation. [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 62–71. Retain the scenario subset for each task and check every reference. [Array filtering](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter).
- Lines 72–83. Initialize integration and delivery separately. Stage applicability originates with the compiled requirement. [Schema validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 84–93. The local forty-character constraint checks revision syntax only. [Revision resolution](https://git-scm.com/docs/git-rev-parse).
- Lines 94–102. Check unique tasks and coverage before resolving dependency references from the entire set. [Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 103–105. Separate proposal rationale, design decisions and behavioral scenarios. [OpenSpec concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md).
- Lines 106–107. Keep task details nested beneath their parent list items. [CommonMark](https://spec.commonmark.org/0.31.2/).
- Lines 108–119. Copy the validated ledger to isolate nested arrays from edits to the input scope. [Structured clone](https://nodejs.org/api/globals.html#structuredclonevalue-options).
- Lines 120–127. Publish each artifact via a temporary sibling and rename. The bundle spans multiple filesystem operations. [Node filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 128–135. Validate the baseline and array shape before indexing any records. Return the prior state on failure. [Array constraints](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 136–147. Copy evidence and reject repeated task IDs before map insertion can overwrite earlier observations. [Map.set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/set).
- Lines 148–153. Omitted properties preserve prior values. Explicit nulls pass to validation. [Object properties](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 154–163. Compare stage applicability with the original record before accepting replacement delivery data. [Object constraints](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 164–171. Validate nested evidence before dereferencing receipts or computing any completion claim. [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 172–176. Compare reported revisions and track publication, adoption, production and blockers independently. [Remote references](https://git-scm.com/docs/git-ls-remote).
- Lines 177–181. Apply universal completion only after schema validation establishes nonempty records. [Array.every](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every).
- Lines 182–184. Both optional query predicates must hold for a record to survive. [Array.filter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter).

### tests/openspec-delivery-compiler.test.ts

- Lines 1–10. Resolve the real schema relative to the test module. [Node path](https://nodejs.org/api/path.html).
- Lines 11–24. Tie a single observable scenario to the fixture requirement. [OpenSpec concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md).
- Lines 25–38. Keep the baseline task independent of release and production obligations. [JSON objects](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 39–53. Verify distinct artifacts and proposed status independently. [Strict assertions](https://nodejs.org/api/assert.html).
- Lines 54–63. Register teardown immediately after creating the temporary output directory. [Node test hooks](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 64–73. Compare the full list of outstanding obligations even when the checkbox is selected. [Assertions](https://nodejs.org/api/assert.html).
- Lines 74–87. Exercise matching integration identifiers with local fixtures. [Remote observations](https://git-scm.com/docs/git-ls-remote).
- Lines 88–95. Change only the observed commit to isolate remote disagreement. [Structured clone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 96–104. Assert separate errors for missing dependencies and scenario gaps. [Assertion errors](https://nodejs.org/api/assert.html).
- Lines 105–116. Pair a valid observation with duplicate and unknown identities and check rollback. [Map replacement](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/set).
- Lines 117–129. Submit valid optional-stage objects against each required stage to test cross-record semantics. [Schema validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 130–143. Missing properties must produce diagnostics without any completion claims. [Required properties](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 144–155. Mutate the original arrays after both operations and revalidate the snapshot. [Structured copy](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 156–169. Confirm a valid pending version update retains all delivery obligations. [Strict equality](https://nodejs.org/api/assert.html).
- Lines 170–178. Exercise malformed JSON values crossing the typed interface. [JSON arrays](https://json-schema.org/understanding-json-schema/reference/array).

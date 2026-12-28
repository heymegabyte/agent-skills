# Conference record validation

## Decision

Keep the schema structural. The resolver checks receipt digests and assignment coverage per round. A schema reader without the underlying exchanges cannot establish that provenance.

Only aggregate evidence and assumptions use sets in the resolver. Preserve repeated decisions, alternatives and disagreements across reviewers. A recorded disagreement may describe an earlier round.

## Section research

The critique parser checks trimmed text. The resolver enforces one exchange per responsibility and round. The local validator supports pattern, local references and uniqueItems directly.

### schemas/architecture-conference.schema.json

- Lines 1–6. Preserve the 2020-12 dialect, resource identity and closed record. [Schema identity](https://json-schema.org/understanding-json-schema/structuring).
- Lines 7–17. Keep all nine keys mandatory even when a collection is empty. [Required properties](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 18–20. Resolve the receipt and lead against local definitions. [Schema references](https://json-schema.org/understanding-json-schema/structuring).
- Lines 21–26. Three exchange slots require three distinct digests. More rounds remain valid. [Array constraints](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 27–29. Preserve each reviewer's conclusions even when repeated. [Array items](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 30–37. Match the resolver's distinct aggregate strings and retain explicit convergence. [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 38–40. Require one non-whitespace character anywhere in the text. [String patterns](https://json-schema.org/understanding-json-schema/reference/string). Preserve 64 lowercase hexadecimal characters for the SHA-256 digest. [Node hashing](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 41–50. Require an identifiable lead with a fixed family and responsibility. [Constant validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 51–59. Require both topic and position and reject extra fields. [Object constraints](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 60–70. Keep three permitted dispositions and require an explanation for each option. [Enumerated values](https://json-schema.org/understanding-json-schema/reference/enum).
- Lines 71–77. Validate disagreement text through the same definition as decision text. [Shared definitions](https://json-schema.org/understanding-json-schema/structuring).
- Lines 78–87. Require at least one evidence item per disagreement and a Boolean resolution flag. [Array length](https://json-schema.org/understanding-json-schema/reference/array).

### tests/conference-schema.test.mjs

- Lines 1–9. Load the repository validator and producer directly through Node 24. [TypeScript support](https://nodejs.org/docs/latest-v24.x/api/typescript.html).
- Lines 10–17. Give each fixture participant a role so assignment runs through production code. [Node test runner](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 18–25. Inject a local response to exercise the asynchronous critique round. [Node test runner](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 26–38. Supply matching critiques and a fixed timestamp to produce repeatable exchange digests. [Hash encoding](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 39–48. Assert both preserved conclusions and deduplicated summaries. [Strict assertions](https://nodejs.org/docs/latest-v24.x/api/assert.html).
- Lines 49–56. Verify that a repeated digest fails even at the minimum length. [Unique items](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 57–65. Cover each distinct text-bearing record and aggregate collection. [String constraints](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 66–72. Include a nonbreaking space and line break to exercise the whitespace class. [Character classes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Character_class_escape).
- Lines 73–79. Mutate a fresh record across five legacy constraints. [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 80–87. Compare exact error paths in stable order to detect unexpected failures. [Strict equality](https://nodejs.org/docs/latest-v24.x/api/assert.html).

## Verification

- The original schema failed ten of twelve focused tests.
- The revised schema passed all 40 tests across conference-schema.test.mjs and evidence-gated-deliberation.test.ts with Node 24.

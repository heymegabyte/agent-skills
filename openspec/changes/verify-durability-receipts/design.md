## Decisions

Use the versioned six-scenario fixture and check each observed transition before issuing a result. Validate structure with the repository schema subset and compare the complete report to fresh deterministic output. This keeps the independent Draft validator useful and covers relationships the subset cannot express.

## Section review and sources

### schemas/durability-evaluation-report.schema.json

- Lines 1–21 retain the closed versioned envelope and controlled evidence label. [Draft 2020-12 validation](https://json-schema.org/draft/2020-12/json-schema-validation) distinguishes format annotations from assertions. Replay checks the fixed time.
- Lines 22–40 require exactly six ordered results. [Tuple validation](https://json-schema.org/understanding-json-schema/reference/array) applies positions in a separate allOf branch so items still checks every record. The local subset skips prefixItems, so replay also compares order.
- Lines 41–61 bind the passing totals and ordered IDs with [constant values](https://json-schema.org/understanding-json-schema/reference/generic). The previous lower bounds admitted seven reported results for six faults.
- Lines 62–88 use a shared [nonblank pattern](https://json-schema.org/understanding-json-schema/reference/string) and the single observation at sequence one emitted for each controlled fault.
- Lines 89–128 require usable state and ownership fields and distinct edge and owner entries. [Object constraints](https://json-schema.org/understanding-json-schema/reference/object) keep each nested record closed.
- Lines 129–157 require one evidence item and a resumable action. [Array length](https://json-schema.org/understanding-json-schema/reference/array) constrains this fixture. Adding more observations or evidence would require updating this contract.

### bin/durability-evaluation.ts

- Lines 1–49 preserve deterministic inputs, references and evidence digests. [Node strict assertions](https://nodejs.org/api/assert.html) provide explicit failures before emitting a pass.
- Lines 50–81 check that the completed receipt is reused, the ready worker alone runs and the release edge survives. [AWS idempotency guidance](https://docs.aws.amazon.com/powertools/python/develop/utilities/idempotency/) distinguishes completed and running operations.
- Lines 82–101 check [duplicate handling](https://docs.aws.amazon.com/powertools/python/develop/utilities/idempotency/) by comparing the returned execution and the entire dispatch list with the first launch.
- Lines 102–123 require the original holder and an attributed collision. [Kubernetes lease coordination](https://kubernetes.io/docs/concepts/architecture/leases/) illustrates the single active leader property.
- Lines 124–143 check all missing release observations. [npm view](https://docs.npmjs.com/cli/v11/commands/npm-view/) describes the registry evidence unavailable in source-only mode. A bad source fixture must fail the simulation.
- Lines 144–157 check the remote mismatch reason and incomplete integration together. [Git revision resolution](https://git-scm.com/docs/git-rev-parse) explains object identity. This test uses synthetic IDs.
- Lines 158–173 require original admission and suppression of the equivalent maintenance trigger using [idempotency semantics](https://docs.aws.amazon.com/powertools/python/develop/utilities/idempotency/).
- Lines 174–196 compare submitted reports with [strict deep equality](https://nodejs.org/api/assert.html) against a fresh run. The CLI continues to emit the original JSON shape. This verifies a controlled simulation only.

### tests/durability-evaluation.test.ts

- Lines 1–21 check the archived receipt through the verifier and recompute its identity independently. [Node test runner](https://nodejs.org/api/test.html) awaits the asynchronous replay.
- Lines 22–51 retain [strict equality checks](https://nodejs.org/api/assert.html) for all six outcomes and use inferred observation types.
- Lines 52–74 mutate counts, ordering, cardinality, ownership, state, evidence and actions. [JSON Schema validation](https://json-schema.org/draft/2020-12/json-schema-validation) supplies the structural constraints.
- Lines 75–93 recompute the outer digest after one semantic change per fault. [Assertion rejection checks](https://nodejs.org/api/assert.html#assertrejectsasyncfn-error-message) ensure replay catches each schema-valid change.
- Lines 94–101 exercise [asynchronous rejection](https://nodejs.org/api/assert.html#assertrejectsasyncfn-error-message) for invalid input, stale identity and repeated IDs with distinct observations.

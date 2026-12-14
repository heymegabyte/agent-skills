## Controlled replay

### bin/evaluate-operational-scenarios.ts

- Lines 1–32 use the same bytes for parsing and [SHA-256 input](https://nodejs.org/api/crypto.html). This avoids attributing earlier output to a later file.
- Lines 33–61 create separate [temporary checkouts](https://nodejs.org/api/fs.html) and use [finally](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch) after each awaited hydration. Input interfaces describe the controlled fixtures.
- Lines 62–70 check the capability, quality and requirement lists as well as the single pending record. [Registry metadata](https://modelcontextprotocol.io/registry/about) does not establish [server initialization](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
- Lines 71–89 assert the one simulated family invocation and sequential mode. The local conference policy defines this fallback.
- Lines 90–102 check focused coverage, required sections and regression checks. [Assertion narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html) protects the optional focused plan.
- Lines 103–126 select the exact project key, use the learning fixture clock to avoid backdating the correction, and [snapshot](https://nodejs.org/api/globals.html) prior records before appending revision two.
- Lines 127–179 preserve the four requirement-level results and their original claim limits. Assert the generated report before returning it.
- Lines 180–190 validate supplied evidence by [strict structural comparison](https://nodejs.org/api/assert.html) with a fresh controlled run. The CLI emits the historical fixture shape.

### schemas/operational-evaluation-report.schema.json

- Lines 1–39 bind the [closed object](https://json-schema.org/understanding-json-schema/reference/object) to the original task and change IDs, three fixture digests, controlled execution and no live use.
- Lines 40–76 require each scenario with [contains](https://json-schema.org/understanding-json-schema/reference/array) and four results. [Object uniqueness](https://json-schema.org/understanding-json-schema/reference/array) alone permits repeated scenario IDs with changed content.
- Lines 77–114 constrain the successful summary, claims, digests and observations. [Patterns](https://json-schema.org/understanding-json-schema/reference/string) reject whitespace-only evidence.
- Lines 115–135 fix the [independence claim](https://json-schema.org/draft/2020-12/json-schema-validation) to false. Lines 136–191 bind [provider attribution](https://json-schema.org/understanding-json-schema/reference/conditionals) to the single-family scenario and require at least two requirement IDs.
- Full Draft 2020-12 validation enforces contains. The standalone schema subset omits it, so use verifyOperationalEvaluation for replay and full identity coverage.

### tests/operational-scenarios-evaluation.test.ts

- Lines 1–26 reproduce the saved report. Lines 27–47 check fabricated independence, false family attribution, empty observations and substituted identity.
- Lines 48–58 check cleanup through an [isolated child](https://nodejs.org/api/child_process.html) and [test teardown](https://nodejs.org/api/test.html). Lines 59–71 check repeated scenarios, changed observations and digest substitution.

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.1-evaluation.json

- Lines 1–26 identify synthetic time, runtime and [fixture hashes](https://nodejs.org/api/crypto.html). The original runtime label remains historical and cannot prove current deployment.
- Lines 27–57 describe the pending [catalog scope](https://modelcontextprotocol.io/registry/about). Lines 58–88 record one controlled Codex call without independence.
- Lines 89–119 cover focused work and omitted dimensions. Lines 120–154 constrain project corrections by [comparing prior state](https://nodejs.org/api/assert.html).
- Lines 155–164 report four passes and explicitly limit the claims. Reproduction checks the fixture result and cannot demonstrate live operation.

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.2-evaluation.json

- Lines 1–40 preserve completed work on resume and the outstanding release edge. Lines 41–74 exercise [idempotent retries](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) against the same dispatch identity.
- Lines 75–108 retain a single [lease holder](https://kubernetes.io/docs/concepts/architecture/leases/) and a waiting writer. Lines 109–142 preserve blocked delivery pending [registry evidence](https://docs.npmjs.com/cli/v11/commands/npm-view) and consumer verification.
- Lines 143–176 compare the tested commit to the [remote expectation](https://git-scm.com/docs/git-push). Lines 177–210 suppress equivalent triggers under [duplicate delivery](https://developers.cloudflare.com/queues/reference/delivery-guarantees/).
- Lines 211–226 list six passing simulations and the report digest. The separate durability suite reproduces the report and checks its state transitions.

## Verification limits

- Three new tests failed before repair. The five scenario tests and three durability tests passed together, along with strict TypeScript.
- Independent Draft 2020-12 checks accepted the original scenario report and rejected all eight repeated-scenario and independence mutations.
- The deterministic simulations use fixed dates and controlled inputs. No provider, production repository, remote release or installed policy was exercised.

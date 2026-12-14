## Evidence scope

This change checks a single archived product review and its independent corroboration. One test file owns these fixed historical comparisons. No runtime consumer of the receipt was found. The architecture and product reviews are separate documents from the same provider family.

### schemas/product-completeness-review.schema.json

- Lines 1–43 bind the [closed envelope](https://json-schema.org/understanding-json-schema/reference/object), [specific review](https://json-schema.org/understanding-json-schema/reference/const), reviewer role and [recorded instant](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 44–87 pin the [CI run](https://docs.github.com/en/rest/actions/workflow-runs) location and blocker receipt path. Compare revisions with independent evidence in tests.
- Lines 88–149 identify counts, assessments, task dispositions and finding links. [Unique array values](https://json-schema.org/draft/2020-12/json-schema-validation) alone allow the same requirement to be assessed twice with different text.
- Lines 150–186 record the historical ledger totals and reviewed revision. They describe the earlier review, before later archive work.
- Lines 187–228 constrain the sole external finding, retain the blocked verdict and reuse [local definitions](https://json-schema.org/understanding-json-schema/structuring) for [meaningful text](https://json-schema.org/understanding-json-schema/reference/string), identifiers and digests.

### tests/product-completeness-review.test.ts

- Lines 1–31 read [archived bytes](https://nodejs.org/api/fs.html) and define the local coverage shape. The unmodified document digest matches the file in Git commit 6169d32967677d876488a2268004f8374c5d7f0a.
- Lines 32–71 enumerate domains, requirement headings, scenarios and numbered tasks. Pair each task with its historical disposition, then compare [exact lists](https://nodejs.org/api/assert.html) and [distinct identities](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 72–100 bind the blocked finding and match the final architecture review. Verify the reviewer [checksum](https://nodejs.org/api/crypto.html) separately from the full document digest. Neither authenticates the signer.
- Lines 101–111 compare actual installation evidence and the independent capability matrix. Preserve the different revision as an explicit diagnostic.
- Lines 112–146 [negative controls](https://nodejs.org/api/test.html) reject unrelated review IDs, fabricated CI links, additional findings, blank explanations, substituted requirements, reassigned blockers and replacement task IDs.

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.4-product-completeness-review.json

- Lines 1–36 identify the reviewer, [evidence digests](https://slsa.dev/spec/v1.1/verifying-artifacts) and historical review scope. Task 10.4 covered 28 requirements, 35 scenarios and 56 numbered tasks.
- Lines 37–60 cover writer [lease ownership](https://kubernetes.io/docs/concepts/architecture/leases/), checkpoint resumption and tested integration. These entries cite earlier controlled results.
- Lines 61–90 cover bounded expansion, [refreshed evaluations](https://platform.openai.com/docs/guides/evaluation-best-practices), single-provider fallback and [recursion control](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).
- Lines 91–136 cover tracing, [idempotent dispatch](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/), interruption, publication and [remote refs](https://git-scm.com/docs/git-ls-remote). Keep the shared-consumer edge blocked.
- Lines 137–163 distinguish [controlled fixtures](https://docs.python.org/3/library/unittest.mock.html) from runtime evidence and [published package metadata](https://docs.npmjs.com/cli/v11/commands/npm-view). The release dependency has the same PC-006 finding.
- Lines 164–204 cover generated policy, installation, [instruction discovery](https://developers.openai.com/codex/guides/agents-md/) and CI. A CI head SHA cannot establish what was installed.
- Lines 205–220 describe independent reviewers and parallel ownership. The asserted fallback exercises the workflow without demonstrating multiple live provider families.
- Lines 221–260 cover hydration, [evaluation scope](https://www.w3.org/WAI/test-evaluate/conformance/wcag-em/), adaptive review, traceability and convergence. The tests compare the original OpenSpec identities and scenario count.
- Lines 261–327 group the 49 supported, three blocked and four pending tasks. Later checkboxes cannot be used to rewrite this snapshot.
- Lines 328–357 preserve the 56-record trace assessment, PC-006 and the historical archive restriction. [Source provenance](https://slsa.dev/spec/v1.1/provenance) and a deployed consumer require separate proof.

## Independent checks and limits

- [Git revision paths](https://git-scm.com/docs/gitrevisions) at b57f593c yield the recorded task digest 76df8dae and original blocker digest e210f52b. The archived specifications are unchanged from that revision.
- The committed delivery trace at b57f593c hashes to 69ce987d. The two review documents agree on 5289b6aa for a regenerated ledger. This check establishes agreement between them only. No identical regenerated artifact or independent review-input digest derivation was established.
- Task 9.2, task 9.4 and the final architecture review identify installation 89e5c7d7. The product review claims b57f593c. Leave that claim unverified pending separate installation evidence.
- These checks preserve the historical document. They do not validate live CI, current SDK availability, consumer adoption or archive readiness.

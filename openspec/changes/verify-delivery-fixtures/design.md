## Decisions

The original suite accepted any error containing the first record path. The revised controls require exact diagnostic lists, including cascaded adoption failures. Validation first checks structure, then references and status consistency. A task can carry a subset of its requirement’s scenarios. Two tasks may cite the same receipt when its entire value agrees.

The historical ledger uses a release record that references later consumer verification tasks. Index all receipts before checking adoption. An absent receipt, contradictory receipt or pending revision cannot substantiate observed delivery. No historical ledger is rewritten.

The examples use synthetic revision and digest values. These checks establish internal consistency only. Actual publication, deployment and observed behavior each require independent evidence.

## Section review

### fixtures/delivery-trace/complete.json

- Lines 1–8. Keep the synthetic source revision and bind the record to its requirement and task. [Revision names](https://git-scm.com/docs/git-rev-parse) [Provenance model](https://www.w3.org/TR/prov-dm/)
- Lines 9–20. Keep a single observable behavior, scenario and matching selection. [Scenarios](https://cucumber.io/docs/gherkin/reference/)
- Lines 21–30. Remove the nonexistent prerequisite from this standalone example. Preserve the owner, changed paths, package and acceptance criteria. [Task dependencies](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies) [OpenSpec concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md)
- Lines 31–58. Separate verification, remote, release, consumer and production expectations. [Build provenance](https://slsa.dev/spec/v1.2/provenance) [Artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts)
- Lines 59–74. Keep implementation paths distinct from the timestamped synthetic test receipt. [Attestations](https://in-toto.io/Statement/v1) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339)
- Lines 75–87. Match the tested revision with the integrated revision and main reference. [Remote references](https://git-scm.com/docs/git-ls-remote) [Revision names](https://git-scm.com/docs/git-rev-parse)
- Lines 88–96. Couple the published version with its digest and evidence identifier. [Versioning](https://semver.org/) [Registry provenance](https://docs.npmjs.com/generating-provenance-statements)
- Lines 97–106. Require a consumer commit, matching version and a passing receipt. [Lockfiles](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/) [Artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts)
- Lines 107–115. Retain the production environment, deployment identity, instant and evidence. [Deployments](https://docs.github.com/en/rest/deployments/deployments) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339)
- Lines 116–129. Keep a resolved blocker with its owner, resolution and evidence. [Task dependencies](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies) [Provenance model](https://www.w3.org/TR/prov-dm/)

### fixtures/delivery-trace/hydrated-scope.json

- Lines 1–8. Use the source revision and hydration reference to identify the change proposal. [OpenSpec concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md) [Revision names](https://git-scm.com/docs/git-rev-parse)
- Lines 9–16. Keep observable behavior distinct from planning decisions. [OpenSpec concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md)
- Lines 17–24. Bind one scenario to the observed outcome. [Scenarios](https://cucumber.io/docs/gherkin/reference/)
- Lines 25–37. Keep task paths, ownership, dependencies and acceptance criteria with the task. [OpenSpec concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md) [Task dependencies](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies)
- Lines 38–52. Distinguish required local and remote observations from optional publication and deployment. [Remote references](https://git-scm.com/docs/git-ls-remote) [Build provenance](https://slsa.dev/spec/v1.2/provenance)

### fixtures/delivery-trace/task-evidence.json

- Lines 1–5. Match the task and implemented path. A checkbox alone cannot close delivery. [OpenSpec concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md)
- Lines 6–17. Match the receipt status, command, digest and recorded instant. [Node tests](https://nodejs.org/api/test.html) [Attestations](https://in-toto.io/Statement/v1) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339)
- Lines 18–32. Match the integration and remote main observations. Replacing all revisions with pending must fail. [Remote references](https://git-scm.com/docs/git-ls-remote) [Revision names](https://git-scm.com/docs/git-rev-parse)

### fixtures/delivery-trace/negative-mutations.json

- Lines 1–9. Require a named mutation with the exact missing requirement diagnostic. [Mutation outcomes](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/) [Object constraints](https://json-schema.org/understanding-json-schema/reference/object)
- Lines 10–23. Reject empty behavior and missing scenarios with separate diagnostics. [String constraints](https://json-schema.org/understanding-json-schema/reference/string) [Array constraints](https://json-schema.org/understanding-json-schema/reference/array)
- Lines 24–36. Distinguish missing ownership from a malformed dependency ID. [Object constraints](https://json-schema.org/understanding-json-schema/reference/object) [String constraints](https://json-schema.org/understanding-json-schema/reference/string)
- Lines 37–57. Preserve separate paths for empty file, package and acceptance lists. [Array constraints](https://json-schema.org/understanding-json-schema/reference/array)
- Lines 58–71. Distinguish missing evidence expectations from implemented code without paths. [Array constraints](https://json-schema.org/understanding-json-schema/reference/array) [Build provenance](https://slsa.dev/spec/v1.2/provenance)
- Lines 72–81. Require both missing receipt diagnostics including the consumer reference. [Attestations](https://in-toto.io/Statement/v1)
- Lines 82–95. Distinguish a malformed revision from an unknown remote state. [Revision names](https://git-scm.com/docs/git-rev-parse) [Enums](https://json-schema.org/understanding-json-schema/reference/enum)
- Lines 96–109. Reject a release without evidence and a delivery without consumers. [Array constraints](https://json-schema.org/understanding-json-schema/reference/array) [Artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts)
- Lines 110–122. Reject an unknown deployment status and missing blocker action. [Deployments](https://docs.github.com/en/rest/deployments/deployments) [Object constraints](https://json-schema.org/understanding-json-schema/reference/object)
- Lines 123–129. Use an explicit addition for an undeclared claim. The local dotted path is fixture syntax. [Object constraints](https://json-schema.org/understanding-json-schema/reference/object) [RFC 6902](https://www.rfc-editor.org/rfc/rfc6902)
- Lines 130–143. Keep unknown scenarios distinct from direct self-dependencies. [Scenarios](https://cucumber.io/docs/gherkin/reference/) [Topological ordering](https://docs.python.org/3/library/graphlib.html)
- Lines 144–153. Require the aggregate conflict and the resulting failed consumer proof. [Artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts)
- Lines 154–169. Pin the different tested and observed revision diagnostics. [Revision names](https://git-scm.com/docs/git-rev-parse) [Remote references](https://git-scm.com/docs/git-ls-remote)
- Lines 170–178. Distinguish version mismatch from absence of a package. [Versioning](https://semver.org/)
- Lines 179–192. Add controls for unknown task IDs and whitespace-only ownership. [Task dependencies](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies) [String constraints](https://json-schema.org/understanding-json-schema/reference/string)
- Lines 193–206. Reject an impossible calendar date and an observation of the wrong branch. [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) [Remote references](https://git-scm.com/docs/git-ls-remote)
- Lines 207–224. Reject a publication with a pending digest or inapplicable release. [Registry provenance](https://docs.npmjs.com/generating-provenance-statements) [Build provenance](https://slsa.dev/spec/v1.2/provenance)
- Lines 225–242. Resolve adoption receipts by ID and reject a pending consumer revision. [Artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts) [Revision names](https://git-scm.com/docs/git-rev-parse)
- Lines 243–260. Detect production with inconsistent applicability and an unrelated record identity. [Deployments](https://docs.github.com/en/rest/deployments/deployments) [Provenance model](https://www.w3.org/TR/prov-dm/)

### schemas/delivery-trace.schema.json

- Lines 1–19. Preserve the Draft 2020-12 root, version, revision and unique nonempty record array. [Schema Core](https://json-schema.org/draft/2020-12/json-schema-core) [Array constraints](https://json-schema.org/understanding-json-schema/reference/array)
- Lines 20–27. Require nonblank text. Keep identifier, path, SHA and explicit pending representations separate. [String constraints](https://json-schema.org/understanding-json-schema/reference/string) [Paths](https://nodejs.org/api/path.html) [Revision names](https://git-scm.com/docs/git-rev-parse)
- Lines 28–52. Close requirements and scenarios to the declared fields. [Object constraints](https://json-schema.org/understanding-json-schema/reference/object) [Scenarios](https://cucumber.io/docs/gherkin/reference/)
- Lines 53–94. Keep dependencies optional in cardinality and task scope lists nonempty. [Array constraints](https://json-schema.org/understanding-json-schema/reference/array) [Task dependencies](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies)
- Lines 95–125. Keep evidence kind and strength as separate enumerations. [Enums](https://json-schema.org/understanding-json-schema/reference/enum) [Build provenance](https://slsa.dev/spec/v1.2/provenance)
- Lines 126–147. Allow proposed tasks without code and unverified tasks without receipts. [OpenSpec concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md) [Array constraints](https://json-schema.org/understanding-json-schema/reference/array)
- Lines 148–159. Keep the receipt identifier, digest, command and recorded instant mandatory. [Attestations](https://in-toto.io/Statement/v1) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339)
- Lines 160–183. Keep tested, integrated and observed revisions separate for semantic comparison. [Remote references](https://git-scm.com/docs/git-ls-remote) [Revision names](https://git-scm.com/docs/git-rev-parse)
- Lines 184–198. Keep at least one explicit consumer decision. [Array constraints](https://json-schema.org/understanding-json-schema/reference/array)
- Lines 199–223. Preserve release applicability, status, package version, digest and evidence IDs. [Versioning](https://semver.org/) [Registry provenance](https://docs.npmjs.com/generating-provenance-statements)
- Lines 224–248. Retain lockfile, commit and verification links for adoption. [Lockfiles](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/) [Artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts)
- Lines 249–273. Keep deployment identity, environment, time and evidence together. [Deployments](https://docs.github.com/en/rest/deployments/deployments) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339)
- Lines 274–299. Keep blocking edge, owner, action and status explicit. [Task dependencies](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies) [Enums](https://json-schema.org/understanding-json-schema/reference/enum)
- Lines 300–337. Close record objects with named references and validate scenario selection. [Object constraints](https://json-schema.org/understanding-json-schema/reference/object) [Schema structure](https://json-schema.org/understanding-json-schema/structuring)

### bin/validate-delivery-trace.ts

- Lines 1–26. Use typed projections only after structural validation. Deep equality compares parsed JSON objects. [Schema Core](https://json-schema.org/draft/2020-12/json-schema-core) [Deep equality](https://nodejs.org/api/util.html)
- Lines 27–54. Resolve dependencies before ordering. Drain the ready queue iteratively and flag cycles. [Topological ordering](https://docs.python.org/3/library/graphlib.html)
- Lines 55–70. Validate the schema before traversing and require unique record and task identities. [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [Array constraints](https://json-schema.org/understanding-json-schema/reference/array)
- Lines 71–83. Compare the shared behavior and bind the record identifier to the requirement and task. [OpenSpec concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md) [Provenance model](https://www.w3.org/TR/prov-dm/)
- Lines 84–94. Permit disjoint scenario subsets and reject conflicting definitions of the same scenario. [Scenarios](https://cucumber.io/docs/gherkin/reference/) [Deep equality](https://nodejs.org/api/util.html)
- Lines 95–102. Index receipts across records. Accept identical reuse while rejecting conflicting evidence. [Deep equality](https://nodejs.org/api/util.html) [Attestations](https://in-toto.io/Statement/v1)
- Lines 103–116. Require code paths, matching receipt status and an actual main revision for integrated work. [Remote references](https://git-scm.com/docs/git-ls-remote) [Revision names](https://git-scm.com/docs/git-rev-parse)
- Lines 117–127. Reject pending publication proof and mismatched adoption versions. [Registry provenance](https://docs.npmjs.com/generating-provenance-statements) [Versioning](https://semver.org/)
- Lines 128–136. Require referenced passing receipts and applicable deployment evidence. [Artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts) [Deployments](https://docs.github.com/en/rest/deployments/deployments)

### tests/delivery-trace-schema.test.ts

- Lines 1–23. Load the actual schema, examples and typed mutation metadata. [Node tests](https://nodejs.org/api/test.html) [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 24–42. Clone each input, traverse only existing fields and distinguish addition, replacement and deletion. [Structured clone](https://nodejs.org/api/globals.html) [RFC 6902](https://www.rfc-editor.org/rfc/rfc6902)
- Lines 43–51. Require a valid complete example and no missing edges after reconciliation. [Strict assertions](https://nodejs.org/api/assert.html) [Artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts)
- Lines 52–65. Reject duplicate probes and match the entire diagnostic list for each mutation. [Node tests](https://nodejs.org/api/test.html) [Strict assertions](https://nodejs.org/api/assert.html) [Mutation outcomes](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/)
- Lines 66–81. Verify closed object definitions and exact duplicate diagnostics. [Object constraints](https://json-schema.org/understanding-json-schema/reference/object) [Array constraints](https://json-schema.org/understanding-json-schema/reference/array)
- Lines 82–100. Verify equivalent reordered objects, conflicting definitions, cross-task evidence and duplicate task IDs. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [Deep equality](https://nodejs.org/api/util.html)
- Lines 101–119. Compile two tasks for disjoint scenarios, then test dependency cycles and scenario conflicts. [Topological ordering](https://docs.python.org/3/library/graphlib.html) [Scenarios](https://cucumber.io/docs/gherkin/reference/)
- Lines 120–134. Replay the actual hydration and evidence pair and reject matching pending values without changing the ledger. [Remote references](https://git-scm.com/docs/git-ls-remote) [Strict assertions](https://nodejs.org/api/assert.html)

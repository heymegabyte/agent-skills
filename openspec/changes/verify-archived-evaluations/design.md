# Task 10.3 evidence checks

## Decision

Use the historical reference paths as identifiers. Read only fixed local files and compare their bytes with the task 10.4 relocation inventory. Reconstruct the recorded remote output from the reviewed commit without contacting the remote.

The blocker recorded at commit `89e5c7d747db31572768c0c449701f5b4a80d5b9` matches the evaluation digest. The current archive contains a later blocker. The offline test uses the historical digest in two review records. The controlled command output and reviewer transcript are unavailable for replay.

The archived schema has digest `4c76632dc505ec7fbf35a432d320e59d3e35aa5d0296febd67db3c7a2d119903`. The relocation record claims `ed0932f9c2a3417f0b88d52d8fbdb1a27949bf091f167a8cf3842672a85a87e6`. The discrepancy remains unresolved. Validate against the available document and report both hashes.

## Section research

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.3-evaluation.json

- Lines 1–8. Tie the evaluation ID and time to the specific change and classify the overall verdict as blocked externally. [Provenance](https://www.w3.org/TR/prov-dm/).
- Lines 9–13. Keep propagation distinct from runtime loading even though both are scenario objects. [Array validation](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 14–20. Recompute the remote reference digest using the reviewed commit, tab separator, full ref and newline. [Git output](https://git-scm.com/docs/git-ls-remote).
- Lines 21–27. The command names a local fixture. Its original output is unavailable. [Test runner](https://nodejs.org/api/test.html).
- Lines 28–35. Preserve the blocker digest as of the original review. The later registry observation cannot replace that evidence. [Historical Git objects](https://git-scm.com/docs/git-cat-file).
- Lines 36–37. A published version requires an independent registry observation. The proposed action remains prospective. [npm view](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 38–41. Scope this pass to coordinator and worker loading. [Provenance activities](https://www.w3.org/TR/prov-dm/).
- Lines 42–48. Check the installation claim against the source revision and receipt hash. [Provenance dependencies](https://slsa.dev/spec/v1.2/provenance).
- Lines 49–55. Check the runtime policy digest independently of the installation reference. [Digest computation](https://nodejs.org/api/crypto.html).
- Lines 56–59. Retain the rerun guidance as history without starting another provider. [Activity records](https://www.w3.org/TR/prov-dm/).
- Lines 60–65. Retain all four limits separating controlled, remote, installed and live observations. [Unique arrays](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 66–71. Match the verdict, evidence strength and review identity across records. [Attribution](https://www.w3.org/TR/prov-dm/).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.3-evaluation.schema.json

- Lines 1–4. The draft declaration and closed object constrain additional keys. [JSON Schema Core](https://json-schema.org/draft/2020-12/json-schema-core).
- Lines 5–15. Required fields omit the instance schema reference. The test verifies it separately. [Required properties](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 16–22. Check fixed identities and the recorded timestamp before comparing times. [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 23–27. A unique class inventory still permits repeated observation classes in child objects. [Array constraints](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 28–35. Each containment rule applies to the top-level inventory. [Conjunction](https://json-schema.org/understanding-json-schema/reference/combining).
- Lines 36–43. Two required entries do not establish two distinct scenario IDs. [Array size](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 44–49. Match the allowed statuses to their corresponding scenario before accepting a verdict. [Enumeration](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 50–58. The independent classification and state enums admit contradictory pairs. Verify their association. [Object constraints](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 59–64. A lowercase hash pattern checks syntax. Recompute hashes where original bytes exist. [Hash API](https://nodejs.org/api/crypto.html).
- Lines 65–68. The required next action stores follow-up guidance. [String validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 69–74. Unique nonempty claim limits can still omit an original entry. Require four in the historical record. [Array validation](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 75–86. Enforce reviewer consistency across documents beyond the schema's independent enumerations. [Object properties](https://json-schema.org/understanding-json-schema/reference/object).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.3-review.json

- Lines 1–5. Verify the review references the evaluation ID and occurs after evaluation. [Timestamp standard](https://www.rfc-editor.org/rfc/rfc3339.html).
- Lines 6–11. Check reviewer role and strength while keeping the historical launcher inert. [Agents and roles](https://www.w3.org/TR/prov-dm/).
- Lines 12–14. A successful review with no findings retains the unresolved publication and identifies the source revision. [Registry observation](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 15–18. The receipt itself can be hashed. Its transcript and final output cannot be reconstructed from digests alone. [Hash API](https://nodejs.org/api/crypto.html).

### tests/archived-evaluations.test.mjs

- Lines 1–6. Use the repository schema validator and Node strict assertions. [Strict mode](https://nodejs.org/api/assert.html).
- Lines 7–12. Resolve a fixed archive URL and hash raw file bytes before decoding. [File URLs](https://nodejs.org/api/fs.html).
- Lines 13–19. Load evaluation, review, relocation and architecture records independently. [JSON](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 20–25. Require exactly one relocation record per file. [Strict equality](https://nodejs.org/api/assert.html).
- Lines 26–30. Recompute four SHA-256 digests and cross-check the evaluation against the architecture review. [Crypto](https://nodejs.org/api/crypto.html).
- Lines 31–39. Pin the observed schema bytes and report the unmatched relocation claim explicitly. [Diagnostics](https://nodejs.org/api/test.html).
- Lines 40–46. Preserve the archived overall verdict and four nonblank limits. [Validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 47–57. Check scenario identity and class multiplicity separately from array size. [Arrays](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 58–66. Recreate the reference line and verify the controlled fixture identity without executing either command. [Git](https://git-scm.com/docs/git-ls-remote).
- Lines 67–77. Compare three receipt paths and hashes to the relocation and review records. [Provenance](https://slsa.dev/spec/v1.2/provenance).
- Lines 78–85. Bind loading claims to the installed source and runtime policy, then identify the reviewer. [Relationships](https://www.w3.org/TR/prov-dm/).
- Lines 86–92. Preserve both the review pass and the outstanding package blocker. [Registry metadata](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 93–99. Require valid timestamps before enforcing chronological order and testing the real records. [Date and time](https://www.rfc-editor.org/rfc/rfc3339.html).
- Lines 100–109. Exercise scenario and evidence substitutions that survive structural validation. [Node tests](https://nodejs.org/api/test.html).
- Lines 110–115. Mutate the review identity, timing, verdict, strength and blocker one at a time. [Assertions](https://nodejs.org/api/assert.html).
- Lines 116–122. Clone each input pair, verify schema acceptance and require an assertion failure from the semantic check. [Cloning](https://nodejs.org/api/globals.html#structuredclonevalue-options).

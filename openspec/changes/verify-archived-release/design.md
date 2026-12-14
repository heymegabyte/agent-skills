# Archived SDK release history

## Decision

Read the three captures in timestamp order. The two earlier captures describe an unapplied patch. The later publication uses a newer version and retains a failed dry run. Cross-check its artifact and adoption against the ledger and controlled consumer only.

The available records permit rehashing the lockfile. The hosted archives and remote receipt are absent, so SHA-256 references to those bytes are checked for consistency or format only. The test never invokes a recorded command.

## Evidence limits

An unversioned npm view command defaults to the latest tag. That command alone cannot establish the absence of a specific patch. Treat absence as a historical assertion. Future release checks should query the exact package version and record its integrity separately from the default tag. [npm view](https://docs.npmjs.com/cli/v11/commands/npm-view/).

## Section research

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-8.3-final-authority-safe-attempt.json

- Lines 1–6. The earliest timestamp governs ordering despite the word final in the filename. [time](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 7–12. Separate the inspected revision from its earlier feature source. Ancestry is reported only. [git](https://git-scm.com/docs/gitrevisions).
- Lines 13–16. The patch plan starts at SDK 1.0.0 and is still pending in the next observation. [semver](https://semver.org/).
- Lines 17–23. Keep the approved workflow filename distinct from local script scope. [workflow](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
- Lines 24–31. The recorded authority decision precludes an improvised single-package release. [approval](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments).
- Lines 32–38. The five digest entries describe selected source files. They cannot establish a published archive hash. [oci](https://github.com/in-toto/attestation/blob/main/spec/v1/statement.md).
- Lines 39–44. Archived capability flags describe one machine at capture time. No current authorization follows. [approval](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments).
- Lines 45–53. Bind the last recorded job to its inspected revision. Zero steps limit the conclusion. [jobs](https://docs.github.com/en/rest/actions/workflow-jobs).
- Lines 54–62. The earlier failed qualification names the feature commit and has its own run URL. [runs](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 63–70. Preserve the difference between the group read endpoint and the hosted endpoint. [view](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 71–82. No publication or adoption is claimed by this observation. [dry](https://docs.npmjs.com/cli/v11/commands/npm-publish/).
- Lines 83–88. Treat the recovery description as a historical decision, never as an instruction to run a release. [approval](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-8.3-blocked-release.json

- Lines 1–5. This blocker falls between the initial attempt and the eventual controlled adoption. [time](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 6–14. Compare the expected patch and unapplied manifest version with the earlier observation. [semver](https://semver.org/).
- Lines 15–21. The displayed command reads the latest tag. The test checks recorded claims only. [view](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 22–24. Match the observed integrity across blockers while retaining the older tarball identity. [lock](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 25–30. Trigger configuration records possible starts. It supplies no successful run. [workflow](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
- Lines 31–41. Check the registry qualification URL against its run ID and repository. [runs](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 42–51. The naming job must preserve its own identity despite sharing a source revision. [jobs](https://docs.github.com/en/rest/actions/workflow-jobs).
- Lines 52–62. The distribution annotation describes a startup failure. The separate job evidence cannot be reused. [check](https://docs.github.com/en/rest/checks/runs).
- Lines 63–68. Preserve the attributed billing blocker without inferring the current account state. [billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions).
- Lines 69–74. A pending version change leaves the manifest on the previous version. [manifest](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 75–79. Registry availability and authorization were separate reported constraints. [view](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 80–86. Recovery requires the recorded release owner and earlier prerequisites. [approval](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments).
- Lines 87–94. Planned artifact and source checks remain prospective until supported by observations. [slsa](https://slsa.dev/spec/v1.0/provenance).
- Lines 95–101. The statement limits claims about tag creation, workflow execution and publication. [dry](https://docs.npmjs.com/cli/v11/commands/npm-publish/).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-8.3-current-release-blocker.json

- Lines 1–8. Read the later package version and publication status from the record independently of its filename. [manifest](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 9–17. A failed rehearsal remains distinct from the later controlled adoption. [jobs](https://docs.github.com/en/rest/actions/workflow-jobs).
- Lines 18–20. Match the archive digest with the delivery ledger. The printed reason alone cannot identify bytes. [oci](https://github.com/in-toto/attestation/blob/main/spec/v1/statement.md).
- Lines 21–24. Compare the readback count with the recorded release scope. The receipt hash has no local preimage. [slsa](https://slsa.dev/spec/v1.0/provenance).
- Lines 25–31. Bind the adopted version and controlled lock path to the ledger and consumer integration. [lock](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 32–34. Compare the exact checked-in lockfile digest and the observed timestamp. [hash](https://nodejs.org/api/crypto.html).

### tests/archived-release.test.mjs

- Lines 1–11. Read local evidence relative to the test module so invocation does not depend on the working directory. [read](https://nodejs.org/api/fs.html).
- Lines 12–23. Pair historical receipts with the controlled manifest, ledger and raw lock bytes. [lock](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 24–34. Validate timestamps before sorting observations and checking blocked outcomes. [time](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 35–43. Compare read endpoints, previous integrity, planned version, changeset and workflow identity. [view](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 44–55. Correlate URLs, revisions and distinct job identities across all recorded qualifications. [runs](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 56–60. Reject any promotion of the failed rehearsal. [jobs](https://docs.github.com/en/rest/actions/workflow-jobs).
- Lines 61–68. Bind the later publication identity to the exact artifact in the delivery trace. [oci](https://github.com/in-toto/attestation/blob/main/spec/v1/statement.md).
- Lines 69–75. Cross-check scope, adoption and consumer integration before hashing the original lock bytes. [hash](https://nodejs.org/api/crypto.html).
- Lines 76–85. Verify the requested and resolved versions and the group tarball location. [lock](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 86–93. Show that a crossed URL satisfies the schema but fails the relational test. [assert](https://nodejs.org/api/assert.html).
- Lines 94–95. Run the complete unmodified record set as a positive control. [test](https://nodejs.org/api/test.html).
- Lines 96–108. Isolate each negative mutation and require the intended failure message. [cloning](https://nodejs.org/api/globals.html).
- Lines 109–118. Distinguish byte-level drift from substitution even when a matching digest is recomputed. [hash](https://nodejs.org/api/crypto.html).

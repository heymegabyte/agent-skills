# Inventory and installation provenance

## Decision

Use the captured paths as data. Resolve the recorded home alias lexically, compare it with installation targets and keep each observed capability separate from runtime proof. The test neither opens a historical host path nor launches a provider.

The existing architecture inventory test already detects the discrepancy between 852 reported dirty paths and 856 summed entries in theme.tools. No original status listing is available to resolve that discrepancy. Preserve both figures.

## Section research

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/baseline-inventory.json

- Lines 1–4. The capture date fixes this inventory before the installation observation. Treat the classification policy as the scope of the snapshot. [time](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 5–14. Track the local agent-skills head and remote tip separately. Both sides have unique commits. [rev](https://git-scm.com/docs/git-rev-list).
- Lines 15–18. The reported 396 entries combine 174 modified and 222 untracked paths. Their status does not establish ownership. [git](https://git-scm.com/docs/git-status).
- Lines 19–27. The two theme.tools tips match. Equal tips leave worktree status undetermined. [rev](https://git-scm.com/docs/git-rev-list).
- Lines 28–39. The theme.tools categories sum to 856. Preserve the conflicting 852 total until the original porcelain listing is available. [git](https://git-scm.com/docs/git-status).
- Lines 40–48. Keep the captured install.doctor master branch distinct from the field name remoteMain. [rev](https://git-scm.com/docs/git-rev-list).
- Lines 49–53. The nine dirty entries remain classified as prior work. [git](https://git-scm.com/docs/git-status).
- Lines 54–63. Compare the installed source location with the later installation. Its earlier diverged checkout remains independent of the canonical edit paths. [tree](https://git-scm.com/docs/git-worktree).
- Lines 64–72. Compare the Codex global instruction path with the later managed destination. [codex](https://developers.openai.com/codex/guides/agents-md/).
- Lines 73–80. Keep Claude file presence separate from prompt interception. [claude](https://code.claude.com/docs/en/memory).
- Lines 81–88. The Gemini instruction digest records bytes independently of CLI availability. [gemini](https://geminicli.com/docs/cli/gemini-md/).
- Lines 89–96. Match the OpenCode global destination without assuming a routed execution succeeded. [opencode](https://opencode.ai/docs/rules/).
- Lines 97–103. A missing file at the captured OpenClaw path cannot rule out a different workspace. Retain the subsequent wrapper classification. [claw](https://docs.openclaw.ai/concepts/agent-workspace).
- Lines 104–111. The Paperclip observation concerns a profile. It carries neither an instruction digest nor a native hook claim. [paper](https://paperclip.ing/docs/).
- Lines 112–119. Codex availability is a dated probe result. [prov](https://www.w3.org/TR/prov-dm/).
- Lines 120–126. Claude availability in this capture indicates installation only. [prov](https://www.w3.org/TR/prov-dm/).
- Lines 127–140. OpenCode installation and the unavailable DeepSeek route remain two separate observations. [opencode](https://opencode.ai/docs/rules/).
- Lines 141–147. An instruction file cannot supply a missing executable. [gemini](https://geminicli.com/docs/cli/gemini-md/).
- Lines 148–154. OpenClaw configuration and executable availability have distinct evidence. [claw](https://docs.openclaw.ai/concepts/agent-workspace).
- Lines 155–162. A Paperclip telemetry record does not establish a runnable local client. [paper](https://paperclip.ing/docs/).
- Lines 163–167. Retain the applying state recorded before archival. [spec](https://github.com/Fission-AI/OpenSpec).
- Lines 168–175. The hydration source digest is historical. Comparing it to the current file would test a different revision. [crypto](https://nodejs.org/api/crypto.html).
- Lines 176–182. The hook record describes prompt submission on Claude. It cannot establish cross-client execution. [hook](https://code.claude.com/docs/en/hooks).
- Lines 183–196. Keep the deliberation primitive and orchestrator separate from evidence of an actual run. [prov](https://www.w3.org/TR/prov-dm/).
- Lines 197–203. A durable execution must be distinguished from the presence of its state helper. [workflow](https://docs.temporal.io/workflow-execution).
- Lines 204–210. The run-state schema records available constraints at capture time. [schema](https://json-schema.org/draft/2020-12/json-schema-core).
- Lines 211–217. The synchronizer source path is relative to the captured tree. Its presence leaves installation provenance unresolved. [path](https://nodejs.org/api/path.html).
- Lines 218–224. Classify the scorer as an artifact rather than evidence of repeated successful convergence. [prov](https://www.w3.org/TR/prov-dm/).
- Lines 225–231. Preserve the launcher artifact without upgrading provider capability. [opencode](https://opencode.ai/docs/rules/).
- Lines 232–239. The wrapper digest records source presence. No model turn is replayed by this test. [prov](https://www.w3.org/TR/prov-dm/).
- Lines 240–243. The named worktree uncertainties remain separate from any later task claim. [git](https://git-scm.com/docs/git-status).
- Lines 244–248. Retain the profile, instruction-loading and capability gaps as limitations on what the snapshot proves. [prov](https://www.w3.org/TR/prov-dm/).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/baseline-inventory.schema.json

- Lines 1–6. The draft and identifier locate this object schema. Additional root fields are disallowed. [schema](https://json-schema.org/draft/2020-12/json-schema-core).
- Lines 7–18. Each required section must be present independently of its contents. [object](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 19–22. The schema fixes the version and marks the timestamp format. Ordering requires a second observation. [validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 23–28. A minimum count alone cannot distinguish repository substitutions. Resolve the installed source separately. [array](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 29–38. Target and provider cardinalities cannot establish the identity of each row. [array](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 39–48. The fixed change ID and explicit state vocabulary limit the OpenSpec observation. [validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 49–59. The schema bounds primitive and uncertainty counts without verifying distinct paths. [array](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 60–76. Required repository fields include ownership and classification alongside revision data. [object](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 77–85. Revision patterns and nonnegative counters constrain shape only. [validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 86–93. The dirty object admits named counters. Arithmetic and historical ownership require separate checks. [object](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 94–106. The installed source has its own definition and identity independent of the repository list. [schema](https://json-schema.org/draft/2020-12/json-schema-core).
- Lines 107–117. Divergence counters and digest strings must also agree with the recorded backup context. [validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 118–130. The target digest is optional in the schema. In this snapshot file presence controls whether a digest exists. [object](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 131–142. Installed and available are independent booleans in the structural definition. [validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 143–156. Primitive digest strings must be hexadecimal. The nullable branch requires a separate check against presence. [string](https://json-schema.org/understanding-json-schema/reference/string).

### tests/archived-baseline.test.mjs

- Lines 1–6. Use the built-in runner and repository schema validator. [node](https://nodejs.org/api/test.html).
- Lines 7–12. Read the checked-in archive relative to the test module without a working Git database. [fs](https://nodejs.org/api/fs.html).
- Lines 13–22. Resolve the home alias using POSIX path rules. Verify capture order, divergence and the later backup claim. [path](https://nodejs.org/api/path.html).
- Lines 23–29. Distinguish editable worktrees from the installed profile and preserve their ownership boundary. [tree](https://git-scm.com/docs/git-worktree).
- Lines 30–44. Join by provider identity. Check present file destinations, digest presence and wrapper-only support. [assert](https://nodejs.org/api/assert.html).
- Lines 45–52. Compare all seven probe names, including unavailable providers. Reject a positive availability claim for an absent installation. [assert](https://nodejs.org/api/assert.html).
- Lines 53–58. Detect noncanonical primitive paths and contradictory digest presence. [path](https://nodejs.org/api/path.html).
- Lines 59–63. Test the actual historical inventory with structural and semantic checks. [node](https://nodejs.org/api/test.html).
- Lines 64–69. Change capture timing, revision, repository ownership and origin while preserving field types. [rev](https://git-scm.com/docs/git-rev-list).
- Lines 70–77. Mutate optional digests, names, paths and capability flags without breaking schema shape. [validation](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 78–85. Clone every case independently. Verify structural acceptance first and require a semantic assertion failure. [api](https://nodejs.org/api/globals.html).

# Historical installation and runtime evidence

## Decision

Read the immutable installation commit directly with Git. Recompute the policy source identifier from the canonical file digest. Match the six profile observations to their installation entries and the coordinator and worker to their own harness declarations.

Require history in full verification runs with REQUIRE_ARCHIVE_HISTORY=1. A checkout without that commit can still check the cross-record relationships. The archived data cannot establish current support, effective billing, transcript contents or machine state. No client is launched.

## Section research

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-9.2-installation.json

- Lines 1–6. Capture time anchors installation before the controlled probe. Scope stays within user configuration. [time](https://www.rfc-editor.org/rfc/rfc3339.html).
- Lines 7–15. Match the explicit clone to both the selected commit and its recorded remote tip. [tree](https://git-scm.com/docs/gitrevisions).
- Lines 16–21. Recompute SHA-256 from the original policy file. Its 40-character prefix identifies content, distinct from the Git commit. [hash](https://nodejs.org/api/crypto.html).
- Lines 22–26. The backup description records recovery intent. No archived bytes independently demonstrate recoverability. [slsa](https://slsa.dev/spec/v1.2/provenance).
- Lines 27–35. Verify the plugin tree against the selected commit without changing checkouts. [git](https://git-scm.com/docs/git-cat-file).
- Lines 36–44. A managed global file is one instruction layer. Local project instructions can still apply. [codex](https://developers.openai.com/codex/guides/agents-md/).
- Lines 45–55. Check the installed hook digest and inspect the original UserPromptSubmit command. [claude](https://code.claude.com/docs/en/hooks).
- Lines 56–64. Installing GEMINI.md does not prove that a Gemini executable was present. [gemini](https://geminicli.com/docs/cli/gemini-md/).
- Lines 65–73. Preserve OpenCode's distinct global instruction path. [opencode](https://opencode.ai/docs/rules/).
- Lines 74–82. The local wrapper proves fixture routing. No adapter invocation is inferred. [paperclip](https://docs.paperclip.ing/reference/adapters/overview/).
- Lines 83–92. A profile fixture cannot establish gateway execution. [openclaw](https://docs.openclaw.ai/concepts/agent-workspace).
- Lines 93–100. Treat drift and preservation counts as historical summaries. Only retained files can be rehashed. [hash](https://nodejs.org/api/crypto.html).
- Lines 101–107. Preserve limits on authority, provider behavior and host actions. [slsa](https://slsa.dev/spec/v1.2/provenance).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-9.3-runtime-loading.json

- Lines 1–11. Bind the later live receipt to the selected clean installation. [time](https://www.rfc-editor.org/rfc/rfc3339.html).
- Lines 12–17. Compare policy name, version, digest and content revision to the installation. [hash](https://nodejs.org/api/crypto.html).
- Lines 18–26. Treat the recorded provider and launcher as claims of this receipt only. [exec](https://developers.openai.com/codex/noninteractive/).
- Lines 27–33. Separate the coordinator process and wrapper invocation from static instruction presence. [exec](https://developers.openai.com/codex/noninteractive/).
- Lines 34–40. Check the coordinator harness and successful first stage. [codex](https://developers.openai.com/codex/guides/agents-md/).
- Lines 41–44. Validate digest syntax only. Normalized fields cannot reconstruct the transcript. [hash](https://nodejs.org/api/crypto.html).
- Lines 45–51. Verify the worker has an independent thread and the worker entrypoint. [exec](https://developers.openai.com/codex/noninteractive/).
- Lines 52–59. Match the observed coordinator ID and require separate worker hydration. [uuid](https://www.rfc-editor.org/rfc/rfc9562.html).
- Lines 60–63. Reject repeated raw transcript or final response hashes without claiming independent transcript verification. [hash](https://nodejs.org/api/crypto.html).
- Lines 64–73. Check all recorded delegation flags and compare both first stages to actual role records. [slsa](https://slsa.dev/spec/v1.2/provenance).
- Lines 74–80. Keep the unsupported attempt outside successful execution counts. [exec](https://developers.openai.com/codex/noninteractive/).
- Lines 81–88. Require all five scope declarations including absence of repository mutation. [slsa](https://slsa.dev/spec/v1.2/provenance).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-9.4-capability-matrix.json

- Lines 1–11. Compare both installed manifest hashes and the commit to local objects. [git](https://git-scm.com/docs/git-cat-file).
- Lines 12–18. The matrix probe states it requested no live turns. Check this independently of later runtime evidence. [slsa](https://slsa.dev/spec/v1.2/provenance).
- Lines 19–33. Separate installed instructions and wrapper behavior from native interception. [codex](https://developers.openai.com/codex/guides/agents-md/).
- Lines 34–45. The later Codex execution does not retroactively count as a live matrix observation. [exec](https://developers.openai.com/codex/noninteractive/).
- Lines 46–59. Confirm the Claude hook and wrapper are separate evidence channels. [claude](https://code.claude.com/docs/en/hooks).
- Lines 60–77. An installed plugin and fixture do not prove provider execution. [plugins](https://code.claude.com/docs/en/plugins-reference).
- Lines 78–91. The snapshot distinguishes a present file and wrapper from the then-missing executable. [gemini](https://geminicli.com/docs/cli/gemini-md/).
- Lines 92–104. Keep unavailable status scoped to the old probe. No current login conclusion follows. [gemini](https://geminicli.com/docs/cli/gemini-md/).
- Lines 105–118. The profile and model catalog are evidence of configuration only. [opencode](https://opencode.ai/docs/rules/).
- Lines 119–131. No live turn was observed in the blocked route. [opencode](https://opencode.ai/docs/rules/).
- Lines 132–145. Compare the explicit profile wrapper to the archived entrypoint. [paperclip](https://docs.paperclip.ing/reference/adapters/overview/).
- Lines 146–158. Preserve the distinction between unverified availability and an absent run. [paperclip](https://docs.paperclip.ing/reference/adapters/overview/).
- Lines 159–172. Workspace files and a controlled wrapper establish local presence only. [openclaw](https://docs.openclaw.ai/concepts/agent-workspace).
- Lines 173–185. Do not equate profile presence with an observed downstream run. [openclaw](https://docs.openclaw.ai/concepts/agent-workspace).
- Lines 186–193. Six wrapper fixtures, one native hook and zero live executions describe different measures. [slsa](https://slsa.dev/spec/v1.2/provenance).
- Lines 194–200. Preserve the stated claim limits when aggregating results. [slsa](https://slsa.dev/spec/v1.2/provenance).

### tests/archived-hydration.test.mjs

- Lines 1–18. Read the three archived records relative to the test file and anchor the installation commit independently. [test](https://nodejs.org/api/test.html).
- Lines 19–32. Distinguish a successful receipt from a failed attempt and require the entire safety declaration. [assert](https://nodejs.org/api/assert.html).
- Lines 33–36. Validate timestamps and order actual observations independently of task numbering. [time](https://www.rfc-editor.org/rfc/rfc3339.html).
- Lines 37–45. Reject duplicate targets and mismatched revisions, locations or clean-state claims. [tree](https://git-scm.com/docs/gitrevisions).
- Lines 46–49. Separate policy identity from checkout identity. [hash](https://nodejs.org/api/crypto.html).
- Lines 50–59. Distinguish native hook fixtures and explicit wrappers. [claude](https://code.claude.com/docs/en/hooks).
- Lines 60–67. Verify a controlled matrix contains no live evidence. [slsa](https://slsa.dev/spec/v1.2/provenance).
- Lines 68–78. Validate independent role, harness, hydration and thread identity. [uuid](https://www.rfc-editor.org/rfc/rfc9562.html).
- Lines 79–88. Compare handoff linkage, first stages and digest separation. [hash](https://nodejs.org/api/crypto.html).
- Lines 89–100. Recompute the tree reference and canonical file hashes using unmodified Git bytes. [git](https://git-scm.com/docs/git-cat-file).
- Lines 101–113. Cross-check executable hook and wrapper declarations against their manifests. [plugins](https://code.claude.com/docs/en/plugins-reference).
- Lines 114–119. Run the real historical observation before mutations. [test](https://nodejs.org/api/test.html).
- Lines 120–133. Mutate copies independently. Require assertion failures for contradictory evidence. [assert](https://nodejs.org/api/assert.html).
- Lines 134–144. Disable replacement objects and lazy fetching. Strict verification fails on missing history. [objects](https://git-scm.com/docs/git).
- Lines 145–151. Read blobs through argument arrays and exercise a mismatched wrapper digest. [process](https://nodejs.org/api/child_process.html).

### package.json

- Lines 62–62. Include all four historical suites in the regular catalog test command. [npm](https://docs.npmjs.com/cli/v11/using-npm/scripts/).

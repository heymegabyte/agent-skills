## Decision

Compare only the owned block. Derive it from the policy and use a fixed inventory for this version. Bind each declaration to an ID, support level, delivery mode and hook flag. Test the schema independently of the lightweight validator.

## Research and verification

### config/instruction-targets.json

- Lines 1–16. Check source bytes and compact text separately. Keep authority with user-controlled directives. [Hashing](https://nodejs.org/api/crypto.html) [AGENTS.md](https://agents.md/) [Claude memory](https://code.claude.com/docs/en/memory)
- Lines 17–46. Repository, plugin and manifest projections have distinct evidence. File presence proves packaging only. [Plugin manifest](https://code.claude.com/docs/en/plugins-reference) [npm files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [AGENTS.md](https://agents.md/)
- Lines 47–66. Coordinator and worker launch receipts are separate evidence from local instructions. [Child processes](https://nodejs.org/api/child_process.html) [AGENTS.md](https://agents.md/)
- Lines 67–86. Paperclip and OpenClaw entries describe the local integration through profiles. [Paperclip](https://paperclip.ing/docs) [OpenClaw workspaces](https://docs.openclaw.ai/concepts/agent-workspace)
- Lines 87–106. Codex and Claude differ in discovery and hook setup. Only the configured Claude path declares a native hook here. [Codex instructions](https://developers.openai.com/codex/guides/agents-md/) [Codex hooks](https://developers.openai.com/codex/hooks/) [Claude memory](https://code.claude.com/docs/en/memory) [Claude hooks](https://code.claude.com/docs/en/hooks)
- Lines 107–128. Gemini and OpenCode use separate configuration paths. Antigravity sign-in cannot prove Gemini context loading. [Gemini context files](https://geminicli.com/docs/cli/gemini-md/) [Gemini hooks](https://geminicli.com/docs/hooks/) [OpenCode rules](https://opencode.ai/docs/rules/) [Antigravity commands](https://antigravity.google/docs/cli/reference/)

### schemas/instruction-targets.schema.json

- Lines 1–33. Fix identity, source paths and authority. Require visible text and exact digest syntax. [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [JSON interoperability](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 34–151. Eleven mutually exclusive matches and an exact count make IDs unique regardless of array order. [Array validation](https://json-schema.org/understanding-json-schema/reference/array) [Core applicators](https://json-schema.org/draft/2020-12/json-schema-core) [Python validation](https://python-jsonschema.readthedocs.io/en/stable/validate/)
- Lines 152–203. Constrain the required object fields. Describe configured hook usage independently from native product capabilities. [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [Claude hooks](https://code.claude.com/docs/en/hooks) [Gemini hooks](https://geminicli.com/docs/hooks/)

### bin/validate-schema-instance.ts

- Lines 91–103. Count successful element checks, discard speculative errors and enforce both bounds only with contains. [Array validation](https://json-schema.org/understanding-json-schema/reference/array) [Core applicators](https://json-schema.org/draft/2020-12/json-schema-core) [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation)

### bin/check-global-homes-policy.mjs

- Lines 1–22. Load only the two allowed TypeScript modules before deregistering the loader. Exercise a dependency installation path. [Module hooks](https://nodejs.org/api/module.html) [TypeScript loading](https://nodejs.org/api/typescript.html)
- Lines 23–28. Require one complete delimiter pair with the expected policy identity. [CommonMark](https://spec.commonmark.org/0.31.2/) [AGENTS.md](https://agents.md/)
- Lines 29–57. Reconstruct the block from the selected source and compare metadata, compact core, all targets and four repository copies. [Hashing](https://nodejs.org/api/crypto.html) [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [AGENTS.md](https://agents.md/)
- Lines 58–89. Reject ambiguous replacements. Check the prior source for a different digest, preserve mode and read back after rename. [Node file operations](https://nodejs.org/api/fs.html) [Paths](https://nodejs.org/api/path.html) [Hashing](https://nodejs.org/api/crypto.html)
- Lines 90–128. Distinguish optional clients, explicit complete inventories, drift and operational errors. [Argument parsing](https://nodejs.org/api/util.html) [Exit status](https://nodejs.org/api/process.html)

### tests/global-policy.test.mjs

- Lines 1–46. Build isolated installations under node_modules with a private home. [Node test runner](https://nodejs.org/api/test.html) [TypeScript loading](https://nodejs.org/api/typescript.html) [Node file operations](https://nodejs.org/api/fs.html)
- Lines 47–73. Mutate source, mirrors and target digests independently and assert no writes. [Node test runner](https://nodejs.org/api/test.html) [Hashing](https://nodejs.org/api/crypto.html)
- Lines 74–106. Verify absence, mode preservation, repair readback, malformed markers and redirected files. [Node file operations](https://nodejs.org/api/fs.html) [Node test runner](https://nodejs.org/api/test.html)
- Lines 107–130. Reject unknown flags and require prior source identity for a digest migration. [Argument parsing](https://nodejs.org/api/util.html) [Hashing](https://nodejs.org/api/crypto.html)

### tests/instruction-targets-config.test.ts

- Lines 1–29. Verify exact target inventory and the canonical digest. [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [Hashing](https://nodejs.org/api/crypto.html)
- Lines 30–42. Keep configured delivery distinct from available provider features. [Claude hooks](https://code.claude.com/docs/en/hooks) [Codex hooks](https://developers.openai.com/codex/hooks/) [Gemini hooks](https://geminicli.com/docs/hooks/)
- Lines 43–73. Mutate each target and exercise element counts including zero, maximum and absent subschemas. [Array validation](https://json-schema.org/understanding-json-schema/reference/array) [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [Python validation](https://python-jsonschema.readthedocs.io/en/stable/validate/)

### control-plane/INSTRUCTION-POLICY.md

- Lines 1–33. Describe file comparison, authority, local overrides, strict inventory and repair limits. [AGENTS.md](https://agents.md/) [Codex instructions](https://developers.openai.com/codex/guides/agents-md/) [Claude memory](https://code.claude.com/docs/en/memory) [Gemini context files](https://geminicli.com/docs/cli/gemini-md/) [OpenCode rules](https://opencode.ai/docs/rules/)
- Lines 78–99. Stop on fetch or status failure and reject dirty trees before merging. [Git status](https://git-scm.com/docs/git-status) [Git fetch](https://git-scm.com/docs/git-fetch) [Fast forward](https://git-scm.com/docs/git-merge) [Git worktrees](https://git-scm.com/docs/git-worktree)

### tests/instruction-policy-docs.test.ts

- Lines 1–29. Check provider boundaries and required runbook topics. [Node test runner](https://nodejs.org/api/test.html) [AGENTS.md](https://agents.md/)
- Lines 30–49. Parse shell examples and remove temporary recipe files after the test. [Node file operations](https://nodejs.org/api/fs.html) [Child processes](https://nodejs.org/api/child_process.html)
- Lines 50–72. Run the update recipe with synthetic Git and Node functions for dirty, failed and successful outcomes. [Git status](https://git-scm.com/docs/git-status) [Fast forward](https://git-scm.com/docs/git-merge) [Node test runner](https://nodejs.org/api/test.html)

### package.json

- Lines 61–61. Run the new contract suites in the standard catalog gate. [Node test runner](https://nodejs.org/api/test.html) [npm files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/)
- Lines 177–177. Ship the retry utility with its consumer entry point. [npm files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/)

### bin/check-package-closure.mjs

- Lines 87–95. Compare the packaged tools, source policy, adapters and templates with the selected checkout. [npm files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/) [Node file operations](https://nodejs.org/api/fs.html)

## Verification boundary

The independent Draft 2020-12 run accepted both inventory orders and rejected 332 mutations. Four installed files were checked read-only. The local fixture uses an isolated home. Runtime instruction loading, launch provenance and live provider access are outside this check.

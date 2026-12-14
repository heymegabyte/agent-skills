# Discovery and package verification

The old long guide passed a suffix test despite an outdated template count. Check both inputs and their separator.
Run `node bin/sync-llms.mjs --write` to rebuild it after edits. Default execution checks drift without writing.

## Research and verification

### llms.txt

- Lines 1–9. Keep the catalog summary short and the long companion optional. [llms](https://llmstxt.org/), [index](https://llmstxt.org/changes.html).
- Lines 10–20. Expose routing and conventions as independent destinations. [llms](https://llmstxt.org/), [md](https://spec.commonmark.org/0.31.2/), [github](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax).
- Lines 21–46. Compare every numbered category with the skill entry files. [skills](https://agentskills.io/specification), [skills2](https://agentskills.io/client-implementation/adding-skills-support).
- Lines 47–76. Split grouped references for readers that take one destination per item. [llms](https://llmstxt.org/), [index](https://llmstxt.org/changes.html).
- Lines 77–130. Index all 49 regular profiles. Six checkout aliases do not ship. [agents](https://code.claude.com/docs/en/sub-agents), [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 131–133. Keep the validation script reachable offline. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

### llms-full.txt

- Lines 1–9. Keep the catalog summary short and the long companion optional. [llms](https://llmstxt.org/), [index](https://llmstxt.org/changes.html).
- Lines 10–20. Expose routing and conventions as independent destinations. [llms](https://llmstxt.org/), [md](https://spec.commonmark.org/0.31.2/), [github](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax).
- Lines 21–46. Compare every numbered category with the skill entry files. [skills](https://agentskills.io/specification), [skills2](https://agentskills.io/client-implementation/adding-skills-support).
- Lines 47–76. Split grouped references for readers that take one destination per item. [llms](https://llmstxt.org/), [index](https://llmstxt.org/changes.html).
- Lines 77–130. Index all 49 regular profiles. Six checkout aliases do not ship. [agents](https://code.claude.com/docs/en/sub-agents), [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 131–133. Keep the validation script reachable offline. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 134–136. Retain the section separator before the conventions. [md](https://spec.commonmark.org/0.31.2/).
- Lines 539–544. Record observed client scope and inspect Claude imports. [memory](https://code.claude.com/docs/en/memory), [check](https://code.claude.com/docs/en/commands).
- Lines 545–547. Check Codex precedence and the two Google clients independently. [codex](https://developers.openai.com/codex/guides/agents-md/), [gemini](https://geminicli.com/docs/cli/gemini-md/), [agyRules](https://antigravity.google/docs/rules/).
- Lines 548–552. Inspect fallback and test harmless scope markers. No live inference is asserted. [open](https://opencode.ai/docs/rules/), [memory](https://code.claude.com/docs/en/memory).

### CONVENTIONS.md

- Lines 403–408. Record observed client scope and inspect Claude imports. [memory](https://code.claude.com/docs/en/memory), [check](https://code.claude.com/docs/en/commands).
- Lines 409–411. Check Codex precedence and the two Google clients independently. [codex](https://developers.openai.com/codex/guides/agents-md/), [gemini](https://geminicli.com/docs/cli/gemini-md/), [agyRules](https://antigravity.google/docs/rules/).
- Lines 412–416. Inspect fallback and test harmless scope markers. No live inference is asserted. [open](https://opencode.ai/docs/rules/), [memory](https://code.claude.com/docs/en/memory).

### bin/sync-llms.mjs

- Lines 1–8. Resolve both guide paths from the module. [modules](https://nodejs.org/api/esm.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 9–21. Validate invocation and reject nonregular output. [cli](https://nodejs.org/api/cli.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 22–31. Signal drift and write only on explicit request. [cli](https://nodejs.org/api/cli.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).

### tests/catalog-guides.test.mjs

- Lines 1–32. Inspect index syntax and regular destinations against both trees. [llms](https://llmstxt.org/), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [assert](https://nodejs.org/api/assert.html).
- Lines 33–38. Compare both source texts including the join. [assert](https://nodejs.org/api/assert.html).
- Lines 39–64. Exercise missing output, drift, conflicting flags and symlinks in a temporary fixture. [tests](https://nodejs.org/docs/latest-v24.x/api/test.html), [child](https://nodejs.org/api/child_process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 65–80. Bind each client to its own primary reference and discovery terms. [memory](https://code.claude.com/docs/en/memory), [codex](https://developers.openai.com/codex/guides/agents-md/), [gemini](https://geminicli.com/docs/cli/gemini-md/), [agyRules](https://antigravity.google/docs/rules/), [open](https://opencode.ai/docs/rules/).

### package.json

- Lines 61–61. Run all four suites with the catalog checks. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [tests](https://nodejs.org/docs/latest-v24.x/api/test.html).

### bin/check-package-closure.mjs

- Lines 87–92. Add every local guide destination and both canonical inputs to the package checks. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [llms](https://llmstxt.org/).
- Lines 169–169. Run the extracted checker in the unpacked tree. [child](https://nodejs.org/api/child_process.html), [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

## Evidence limits

The remaining conventions text is copied exactly and checked as a whole. Its technical claims require their own review.
Local link validation covers files in this repository and its archive. It does not assert remote availability.

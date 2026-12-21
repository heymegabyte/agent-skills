# Protect policy updates

## Operator procedure

- Preview with `node bin/enforce-multi-swarm-across-skills.ts --check`. Exit 0 means clean, 1 means proposed edits and 2 means invalid arguments or an operational error.
- Apply by omitting `--check`. Use `--root PATH` to target a specific checkout. The tool never selects a second checkout from HOME.
- In the selected repository, run `node bin/gen-codex-skills.mjs` followed by its `--check` mode and the policy check. Inspect the diff before publication.

## Boundaries and evidence

- The eight compact lifecycle sources must stay free of copied orchestration doctrine according to the existing routing suite. New skills in this repository can use the same relative workflow link.
- The enforcer preserves authored domain guidance. Existing full sections receive missing directives. Older complete bullets elsewhere in the document count toward coverage.
- The scanner handles the catalog's top-level headings, fenced examples, frontmatter and block comments. It is not a general Markdown parser. Generated Codex documents belong to their generator.
- The plan completes before any replacement. Per-file visibility is atomic on a local filesystem. Use one writer because there is no checkout-wide rollback or lock.
- A temporary clone showed five source edits, four generated changes and a clean second plan. All 54 Codex mirror files matched. Confidence is 0.94 for the exercised layouts.
- The evidence below covers the updater and regression suite plus the indicated guidance ranges. It does not qualify the live providers or external installations.

## Section review

### bin/enforce-multi-swarm-across-skills.ts

- Lines 1–15. Resolve the default checkout from the module URL and use the shared direct-entry guard. [nodejs.org](https://nodejs.org/api/esm.html).
- Lines 16–24. Recognize the existing skill and agent heading conventions. [agentskills.io](https://agentskills.io/specification).
- Lines 25–35. Keep whole-change ownership, reuse and verification requirements for existing profiles. [code.claude.com](https://code.claude.com/docs/en/sub-agents).
- Lines 36–46. Separate candidate metadata from the original and proposed text required to apply edits. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 47–62. Discover real directories and avoid descending into skill aliases. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 63–79. Include nested OpenClaw sources and regular agent profiles within the chosen checkout. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 80–90. Ignore frontmatter while preserving the raw source lines. [agentskills.io](https://agentskills.io/specification).
- Lines 91–101. Track fence length and delimiter before recognizing policy syntax. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 102–114. Ignore comment blocks and refuse an unclosed region before writing. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#html-blocks).
- Lines 115–125. Identify a single live policy heading and retain the source newline convention. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#atx-headings).
- Lines 126–132. Resolve compact guidance relative to each source file and leave generated mirrors alone. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#links).
- Lines 133–144. Repair absent directives while preserving real catalog bullets and existing domain prose. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#list-items).
- Lines 145–152. Insert new bullets before the following heading and preserve unrelated text. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/splice).
- Lines 153–160. Decode UTF-8 strictly and preserve byte order marks. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 161–170. Plan all candidate edits before applying the first change. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 171–188. Recheck source content and mode before renaming a staged sibling into place. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 189–192. Retain the existing public root updater and count result. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 193–205. Validate the check and root arguments without using an implicit home path. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 206–220. Return a nonzero check status for drift and distinguish operational errors. [nodejs.org](https://nodejs.org/api/process.html).

### tests/end-of-prompt-delivery-closure.test.ts

- Lines 1–16. Register temporary directory cleanup with the test runner. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 17–33. Verify that a second pass makes zero changes and delivery guidance appears once. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 34–45. Keep a test for the separate hydrated brief contract. [agentskills.io](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 46–63. Keep reference-only sources and generated mirrors byte-identical. [agentskills.io](https://agentskills.io/specification).
- Lines 64–81. Exercise frontmatter, fences, comments, CRLF and an unrelated following heading. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 82–92. Verify missing agent instructions despite examples with matching markers. [code.claude.com](https://code.claude.com/docs/en/sub-agents).
- Lines 93–111. Exercise links, invalid UTF-8, duplicate headings and unclosed blocks before any writes. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 112–132. Run the CLI from a temporary checkout with an independent HOME. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 133–140. Fail the catalog suite on new policy drift without mutating source files. [nodejs.org](https://nodejs.org/api/test.html).

### paperclip-stage-verdict/SKILL.md

- Lines 1–10. Keep the trigger scoped to formal verdicts. [agentskills.io](https://agentskills.io/specification).
- Lines 11–15. Preserve the role assignment check for the installed execution policy. [docs.paperclip.ing](https://docs.paperclip.ing/guides/power/execution-policy/).
- Lines 16–21. Keep the decision and readback sequence distinct from implementation work. [docs.paperclip.ing](https://docs.paperclip.ing/api/issues/).
- Lines 22–26. Route material implementation through the shared workflow without adding reviewer authority. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#links).

### skills/paperclip/SKILL.md

- Lines 1–5. Preserve the compatibility skill identity. [agentskills.io](https://agentskills.io/specification).
- Lines 6–11. Retain the shared procedure and formal stage review dependency. [docs.paperclip.ing](https://docs.paperclip.ing/guides/power/execution-policy/).
- Lines 12–13. Resolve the workflow two directories above this compatibility entry. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#links).

### 28-cf-integrations-reference/SKILL.md

- Lines 84–91. Restore missing dispatch guidance in the existing section. [opencode.ai](https://opencode.ai/docs/cli/).

### .agents/skills/28-cf-integrations-reference.md

- Lines 82–89. Check the flat provider projection of the repaired policy. [developers.openai.com](https://developers.openai.com/codex/skills/).

### .agents/skills/cf-integrations-reference/SKILL.md

- Lines 82–89. Check the discoverable projection of the same directive. [developers.openai.com](https://developers.openai.com/codex/skills/).

### .agents/skills/paperclip-stage-verdict.md

- Lines 25–29. Verify the flat mirror link reaches the shared workflow. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#links).

### .agents/skills/paperclip-stage-verdict/SKILL.md

- Lines 25–29. Verify the directory mirror link resolves from its deeper path. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#links).

### openclaw-integration/skills/tri-harness-deepseek-ollama-routing/SKILL.md

- Lines 95–96. Append the repository workflow after the provider routing procedure. [docs.openclaw.ai](https://docs.openclaw.ai/concepts/model-providers).

### skills/autonomous-service-provisioning/SKILL.md

- Lines 118–125. Add a procedural reference without changing secret and cost approval boundaries. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).

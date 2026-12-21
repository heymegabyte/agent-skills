## Drift checks

Run `node bin/bounded-drift-detector.ts --source-revision "$(git rev-parse HEAD)" --json` from the selected checkout. To examine installed targets add `--installed-root "$HOME"`. Without that option, optional installations remain unverified. Automation should inspect the JSON status. The existing CLI exits zero for both PASS and UNVERIFIED, one for DRIFT and two for invalid input.

The manifest describes the canonical file, repository projections, installed user files and the Copilot publication target. A pass covers the managed block alone on projected surfaces. The selected Git revision identifies the intended repair checkout. The policy content determines the managed source revision.

Checks assume a stable local checkout. A symlinked root may be selected explicitly. Manifest paths cannot traverse descendant links. The detector emits no repair command for unavailable targets, unverified canonical content, exact comparisons or ambiguous policy boundaries. Review any suggested command and recheck the paths before running it.

### bin/bounded-drift-detector.ts

- Lines 1–15. Use filesystem observations and retain the caller-visible status contract. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 16–21. Validate relative components before selecting a root. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 22–47. Require explicit schema, nonempty targets, unique identifiers and supported modes. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 48–58. Inspect each path component and accept regular files only. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 59–60. Treat paths as literal shell arguments in any suggested command. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Single-Quotes.html).
- Lines 61–71. Keep the selected revision separate from policy content identity. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 72–79. Never substitute the working directory for an absent installed root. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 80–87. Distinguish a missing optional file from a failed read. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 88–97. Compare exact output bytes before decoding. Reject invalid UTF-8 on managed surfaces. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 98–109. Offer a manual repair only for recoverable managed content with a verified canonical reference. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Single-Quotes.html).
- Lines 110–128. Keep the three report states and validate CLI options. [nodejs.org](https://nodejs.org/api/util.html).

### config/bounded-drift-targets.json

- Lines 1–12. Keep the policy file digest distinct from the baseline Git revision. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 13–18. Check the repository AGENTS entry. [developers.openai.com](https://developers.openai.com/codex/guides/agents-md/).
- Lines 19–24. Compare only the managed projection in the repository Claude file. [code.claude.com](https://code.claude.com/docs/en/memory).
- Lines 25–30. Include the repository Codex projection as a local convention. [developers.openai.com](https://developers.openai.com/codex/guides/agents-md/).
- Lines 31–36. Check the repository Gemini instructions. [geminicli.com](https://geminicli.com/docs/cli/gemini-md/).
- Lines 37–43. Check the Codex home under the supplied root. [developers.openai.com](https://developers.openai.com/codex/guides/agents-md/).
- Lines 44–50. Keep Claude user instructions optional when no installation is selected. [code.claude.com](https://code.claude.com/docs/en/memory).
- Lines 51–57. Compare the Gemini home independently of client sign-in. [geminicli.com](https://geminicli.com/docs/cli/gemini-md/).
- Lines 58–64. Include the default OpenCode home used by the existing fleet projection. [opencode.ai](https://opencode.ai/docs/instructions/).
- Lines 65–72. Check the repository Copilot publication path separately. [docs.github.com](https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions).

### tests/bounded-drift-detector.test.ts

- Lines 1–31. Clean up each disposable source and installed directory. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 32–42. Check unchanged content across selected revisions. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 43–59. Preserve unmanaged text and classify an absent installation. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 60–80. Exercise entry points from a symlinked checkout. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 81–92. Reject empty collections, duplicates and unsupported options. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 93–105. Reject a linked parent and an absent required root. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 106–117. Distinct invalid UTF-8 bytes must still produce a difference. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 118–124. Assert all four default repository and installed paths. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 125–138. Confirm literal arguments with a stub command and suppress repairs after canonical drift. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Single-Quotes.html).

# Explicit wrapper contract

## Decision

Parse options once. Reject duplicate flags, unexpected arguments and absent values. Validate the fields consumed by the wrapper, including the original request, before emitting a receipt or handing off. The existing hydrator can resolve a nested working directory to its repository root. Preserve that behavior.

Use a temporary synthetic hydrator to exercise malformed responses without launching a provider. Treat the manifest as the repository's routing decision and test its entries exactly. Native support in this inventory describes the installed hook integration only.

## Section research

### config/prompt-hydration-entrypoints.json

- Lines 1–4. Preserve the version and stage marker. [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 5–10. Keep the installed prompt submission hook native. [claude](https://code.claude.com/docs/en/hooks).
- Lines 11–16. Keep explicit dispatch separate from AGENTS.md discovery. [codex](https://developers.openai.com/codex/guides/agents-md/).
- Lines 17–22. Keep GEMINI.md context discovery separate from dispatch. [gemini](https://geminicli.com/docs/cli/gemini-md/).
- Lines 23–28. Preserve the explicit entry alongside OpenCode rules. [opencode](https://opencode.ai/docs/rules/).
- Lines 29–34. Treat adapter execution as an explicit call. [paper](https://docs.paperclip.ing/reference/adapters/overview/).
- Lines 35–40. Distinguish workspace instructions from execution. [claw](https://docs.openclaw.ai/concepts/agent-workspace).
- Lines 41–46. Keep coordinator invocation explicit. [child](https://nodejs.org/api/child_process.html).
- Lines 47–53. Keep worker invocation explicit. [child](https://nodejs.org/api/child_process.html).
- Lines 54–59. Match the two handoff flags against parsed options. [args](https://nodejs.org/api/util.html#utilparseargsconfig).
- Lines 60–69. Verify exact membership and uniqueness. [sets](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 70–72. Reserve orchestrator execution for trusted host calls. [bun](https://bun.sh/docs/runtime).

### bin/prompt-hydration-entry.mjs

- Lines 1–11. Resolve package resources relative to the script URL. [url](https://nodejs.org/api/url.html).
- Lines 12–27. Count tokens before duplicate options can silently override earlier values. [args](https://nodejs.org/api/util.html#utilparseargsconfig).
- Lines 28–40. Require paired paths and a supported harness. [args](https://nodejs.org/api/util.html#utilparseargsconfig).
- Lines 41–51. Decode UTF-8 across asynchronous chunks and catch stream errors. [streams](https://nodejs.org/api/stream.html).
- Lines 52–65. Validate object shapes and require nonblank text. [schema](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 66–78. Preserve distinct suppression and depth outcomes. [proc](https://nodejs.org/api/process.html).
- Lines 79–89. Keep the bounded Node invocation and pass the prompt on stdin. [child](https://nodejs.org/api/child_process.html).
- Lines 90–104. Check the returned identity, coverage and focused plan before dispatch. [schema](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 105–111. Compare canonical checkout paths and exact prompt text. [fs](https://nodejs.org/api/fs.html).
- Lines 112–124. Forward checked input and propagate host completion. [child](https://nodejs.org/api/child_process.html).
- Lines 125–132. Emit a single serialized receipt on success. [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 133–137. Retain failure status and a bounded diagnostic. [proc](https://nodejs.org/api/process.html).

### tests/prompt-hydration-entrypoints.test.ts

- Lines 1–19. Load the manifest and test dependencies. [test](https://nodejs.org/api/test.html).
- Lines 20–40. Compare exact harness, command and handoff definitions. [assert](https://nodejs.org/api/assert.html).
- Lines 41–60. Exercise narrow requests through each explicit entry. [child](https://nodejs.org/api/child_process.html).
- Lines 61–74. Cover the full matrix for material work. [assert](https://nodejs.org/api/assert.html).
- Lines 75–96. Check equivalent maintenance suppression across both paths. [claude](https://code.claude.com/docs/en/hooks).
- Lines 97–122. Exercise mismatched and matched handoffs with a failing fixture. [bun](https://bun.sh/docs/runtime).
- Lines 123–146. Reject ambiguous arguments and malformed requests before suppression. [args](https://nodejs.org/api/util.html#utilparseargsconfig).
- Lines 147–175. Isolate malformed child responses in a temporary package and verify cleanup. [test](https://nodejs.org/api/test.html).

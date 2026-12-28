# Prompt intake and child diagnostics

Use the router's existing stdin protocol. The router reserves option-shaped arguments, and child process errors can include arguments and stderr.
Preserve successful context delivery and the existing error status. The hook supplies context and cannot prove that engineering work ran.

## Section review

### bin/prompt-hydration-hook.mjs

- Lines 1–15. The adapter serves the [Claude UserPromptSubmit event](https://code.claude.com/docs/en/hooks). Only the configured event receives this output.
- Lines 16–26. Flush the [streaming UTF-8 decoder](https://nodejs.org/api/util.html#class-utiltextdecoder). An incomplete final sequence fails before parsing.
- Lines 27–41. Validate the request shape before using the legacy alias. [JSON](https://www.rfc-editor.org/rfc/rfc8259.html) permits scalar values that cannot represent hook input.
- Lines 42–55. Preserve the maintenance suppression receipt and depth guard. Success uses [structured hook output](https://code.claude.com/docs/en/hooks).
- Lines 57–74. Capture child stderr using explicit pipes. The prompt enters the hydrator through [execFileSync input](https://nodejs.org/api/child_process.html#child_processexecfilesyncfile-args-options).
- Lines 76–87. Use the same channel for Python. Set [Python standard stream encoding](https://docs.python.org/3/library/sys.html#sys.stdin) independently of the caller's locale.
- Lines 88–100. Keep shortlist order and the existing limit of 15. Exercise the actual router in an [isolated subprocess](https://nodejs.org/api/child_process.html).
- Lines 102–111. Return context on success. Exit 1 reports a hook error and carries no explicit prompt denial. See [Claude hook exit handling](https://code.claude.com/docs/en/hooks).

### bin/prompt-hydrator.ts

- Lines 1927–1936. Decode raw stdin with a fatal [TextDecoder](https://nodejs.org/api/util.html#class-utiltextdecoder). Preserve an initial byte order mark as prompt text.

### tests/route-health.test.mjs

- Lines 57–86. Isolate the host fixture with a [temporary directory](https://nodejs.org/api/fs.html#fsmkdtempsyncprefix-options) and inspect both child argument lists.
- Lines 87–98. Verify Unicode and option-like prompts with [Python stdin](https://docs.python.org/3/library/sys.html#sys.stdin).
- Lines 99–108. Make both children echo a canary on failure and inspect both [captured streams](https://nodejs.org/api/child_process.html).
- Lines 109–122. Reject invalid records and byte sequences before maintenance admission. [UTF-8 interchange](https://www.rfc-editor.org/rfc/rfc8259.html#section-8.1).

### tests/hydrator-contract.test.ts

- Lines 176–189. Execute both CLI paths on truncated input and verify status and output using [spawnSync](https://nodejs.org/api/child_process.html).

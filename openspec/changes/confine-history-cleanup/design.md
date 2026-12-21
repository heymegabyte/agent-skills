## Cleanup boundaries

This optional local override can shorten rewind history. Preview the logical bytes, close concurrent writers and use `--apply` only when loss of those sessions is intended. Path checks reduce replacement risk but cannot make concurrent filesystem mutation safe. Trees containing special entries are skipped.

### bin/gc-claude-home.mjs

- Lines 1–14. Keep the 30-day and 100 MiB local policy distinct from Claude retention. [code.claude.com](https://code.claude.com/docs/en/checkpointing).
- Lines 15–20. Inspect directory entries without following linked roots. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 21–36. Group snapshots by session, use the newest save and exclude incomplete trees. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 37–55. Prefer recent sessions within the byte limit and keep 20 backups per directory. [code.claude.com](https://code.claude.com/docs/en/checkpointing).
- Lines 56–70. Recheck identities and remove only inspected entries without recursive force. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 71–91. Validate the sole mutation flag and build every plan before cleanup. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/esm.html#importmetamain).
- Lines 92–95. Keep imports inert and report errors. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/esm.html#importmetamain).

### tests/gc-claude-home.test.mjs

- Lines 1–27. Use disposable home directories and remove only test-owned fixtures. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 28–37. A redirected backup directory blocks an earlier history deletion. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 38–46. Exercise imports, dry runs and conflicting arguments in child processes. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 47–59. Preserve a recent session including epoch-dated snapshots at the exact cap. [code.claude.com](https://code.claude.com/docs/en/checkpointing).
- Lines 60–71. Verify recursive logical bytes and excluded links. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 72–84. Check a linked home and a linked descendant without touching user data. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).

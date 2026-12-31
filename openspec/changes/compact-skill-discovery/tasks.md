- [x] 1. Bound discovery for all published names and preserve specialist access.
- [x] 2. Remove repeated delivery prose and fix starter conflicts. Check generated mirrors and routing.
- [x] 3. Verify budget diagnostics and positive and negative routing cases.
- [ ] 4. Confirm the affected Orca worker starts cleanly, resolves a specialist and completes a task.

The 58-name catalog costs 5,101 bytes in the local listing format, down from 12,084. The opt-in worker profile uses 95 bytes and retains a map to all 58 entries. These measurements exclude provider overhead. The Orca runtime was unavailable on the inspected host.

- [x] 5. Compare Codex names and paths at normal and constrained budgets. Verify that a reduced budget can drop entries when compression is off.
- [x] 6. Prioritize named skills and preview only the most specific next reads without removing dependency or scope checks.
- [x] 7. Verify a positive synthetic finding through the local Claude Stop hook. Scope this result to Claude.

Step 4 remains open. The tested Mac had Codex 0.179.0 but no Orca runtime. Local Codex retained 226 entries at 2,500 tokens with compression and 127 without it. Recheck on the actual worker because account homes and plugin inventories differ.

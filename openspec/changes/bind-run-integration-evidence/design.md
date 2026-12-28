## State transitions

Use the same swarm input for both transitions. When integration supplies only the terminal attempts, also pass the original input as `swarmEvidence`. Its digest must match the preceding phase. The final result for each node must be present exactly once and match the accepted source. The orchestrator separately checks the planned node set, provider identities and reviewed contract. The state check requires an explicit passing verdict on every review.

Keep dispatch completion bound to the managed worker. Check brief fields and the 16,384-byte persistence limit before recording a launch. Enforce transition time against the latest checkpoint and prior phase receipt. These changes apply to new transitions. Existing snapshots retain their original receipt digests.

### bin/orchestration-run-state.ts

- Lines 1–99. Separate run identity, durable tasks and receipt evidence. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 100–168. Replay phase digests with checkpoint snapshots. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 169–222. Validate dependencies and refresh readiness after changes. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 223–273. Preserve checkpoint history and external delivery edges. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 274–336. Prevent a direct status update from bypassing a running dispatch. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 337–530. Keep maintenance and writer lease times separate from phase evidence. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 531–591. Serialize file-backed writer updates under the run lock. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 592–625. Bound the encoded worker brief and reject blank list entries. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 626–671. Reuse completed receipts and preserve the history of reassigned work. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 672–848. Check context handoff and recovery times against the relevant observations. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 849–909. Reconcile task identities and dependencies before replay. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 910–934. Match active or completed dispatches to task state and stored evidence. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 935–961. Preserve the independent writer lease replay check. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 962–981. Reject a phase time earlier than its inputs. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 982–1021. Validate phase prerequisites before constructing receipts. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every).
- Lines 1022–1042. Bind the final per-node map to the prior swarm input and check the integrated source. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 1043–1054. Require affirmative review receipts before completion. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every).
- Lines 1055–1103. Preserve validation at the snapshot publication boundary. [nodejs.org](https://nodejs.org/api/fs.html).

### bin/evidence-gated-orchestrator.ts

- Lines 679–704. Compare the terminal execution of each expected node before advancing. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 705–707. Supply the original swarm evidence alongside terminal executions. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 708–733. Retain the stricter provider-specific and contract-specific review checks. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every).

### tests/orchestration-pipeline.integration.test.ts

- Lines 1–30. Register fixture cleanup before the first write. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 31–48. Verify inventory, research and three independent fixture providers. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 49–68. Exercise dependency scheduling with a synthetic checkout and exact source observations. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 69–76. Assert the exact receipt list and a positive build integration observation. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every).
- Lines 77–86. Reject missing or mismatched source evidence and omitted failures. [git-scm.com](https://git-scm.com/docs/git-update-ref).
- Lines 87–96. Exercise duplicate, partial and inconsistent integration results. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 97–107. Reject negative and untyped verdicts and verify the complete phase sequence. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 108–128. Remove both temporary roots after symlink, hostile input and cancellation checks. [nodejs.org](https://nodejs.org/api/fs.html).

### tests/idempotent-task-dispatch.test.ts

- Lines 1–53. Check duplicate delivery, completion reuse and independent dispatches. [aws.amazon.com](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
- Lines 54–84. Preserve central ownership, reassignment and dependency tests. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 85–92. Check earlier and equal checkpoint times. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 93–104. Test invalid limits, blank entries, direct completion and worker evidence. [nodejs.org](https://nodejs.org/api/buffer.html).

## Historical validation limits

These archived fixtures are historical observations. The task 1.2 contract digest matches the fixture at `89e5c7d7`, while the recorded test digest differs from the committed test. The task 10.5 command omits the exact 34-test selection. Task 10.6 has an earlier timestamp than task 10.5. Both integration commits are ancestors of the reviewed checkout and the second changes JSON formatting without changing either decoded value.

Use the [later reconciliation](../archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.7-current-reconciliation.md) and [delivery trace](../archive/2026-11-29-operational-prompt-hydration-workflow/delivery-trace.json) for subsequent outcomes. The present review used Git objects and local tests. It did not rerun historical hosted jobs or publish a package.

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-1.2-red.json

- Lines 1–31. Treat the ten failures as fixture observations for that revision. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 32–40. Compare both stored digests with the contract and test bytes separately. [git-scm.com](https://git-scm.com/docs/git-show).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-1.3-red.json

- Lines 1–29. Distinguish seven focused failures from the baseline command. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 30–32. Discovery and invocation have separate outcomes. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 33–52. Keep the seventeen passing baseline tests separate from the failing contracts. [nodejs.org](https://nodejs.org/api/test.html).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-1.4-red.json

- Lines 1–38. Attribute failures to missing functions and premature convergence. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 39–43. Require ancestry evidence for integration claims. [git-scm.com](https://git-scm.com/docs/git-merge-base).
- Lines 44–49. Limit conclusions to the recorded run. [nodejs.org](https://nodejs.org/api/test.html).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-1.5-red.json

- Lines 1–17. A missing verifier prevents a release-chain conclusion. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 18–37. The passing control does not establish publication. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-ci/).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.5-validation.json

- Lines 1–13. Check the local Python suite separately from installation. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 14–28. Separate named commands from the omitted focused test selection. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 29–52. Preserve the recorded validation result and unverified installed-target status. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/cli.md).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.6-remote-integration.json

- Lines 1–25. Distinguish the recorded hosted outcomes of the two commits. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 26–36. Keep the source revision separate from package publication. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 37–39. Check both commits against the current ancestry. [git-scm.com](https://git-scm.com/docs/git-merge-base).

### openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence/task-10.7-reconciliation.json

- Lines 1–23. Scope the repairs to the named source revision. [git-scm.com](https://git-scm.com/docs/git-show).
- Lines 24–29. Historical job status requires a separate hosted record. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-jobs).
- Lines 30–58. Use the subsequent reconciliation for archive readiness. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md).

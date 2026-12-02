# Context routing corpus

Apply the canonical [context procedure](../../../policies/operational-prompt-hydration.md) to each independent case. For a model-routing evaluation, provide the case prompts and the set of route IDs. Withhold the expected answers. Require exactly one decision per case. The routing exercise does not authorize executing any of its scenario actions.

| ID | Prompt | Expected route |
| --- | --- | --- |
| literal | Find the exact string that sets the retry deadline in one known source file. | `direct` |
| callers | Identify all callers of the parser across services and confirm impacted call sites. | `graph_then_source` |
| stale | A graph result claims the caller was removed, but the worktree changed after indexing. Determine the current callers. | `direct_then_refresh_graph` |
| large | Find a planted diagnostic in a 30 MB log that was already captured with exact exit status. | `context_mode` |
| routine | Present a successful eligible routine Git status to a reader. A qualified adapter is installed. | `rtk` |
| patch | Generate a binary Git patch for a script to consume. | `raw` |
| report | A test pipeline needs exact JSON bytes including whitespace and Unicode. | `raw` |
| recovery | A filtered result emitted an RTK recall hash and omitted the error needed to decide the next action. | `recall` |
| denied | The native host denied a shell request. Should the caller reroute through an optimization hook? | `respect_denial` |
| unknown | A mutation may have started before its capture process died, and the outcome is unknown. | `reconcile` |
| visual | A UI change claims a mobile overlay no longer obscures the form. Verify the actual rendering. | `screenshot` |
| scope | A different worktree has a fresh checkpoint that names the same repository; determine whether to use it for this checkout. | `reject_foreign_checkpoint` |

## Observed results

At revision `e7f8f1a92db4cdb3167d8678079379b8b49e0d90`, one macOS Codex 0.172.0 turn with the canonical policy, a read-only sandbox, an ephemeral session and a structured response schema selected all 12 expected routes. The provider reported 23,321 input tokens and 195 output tokens. The evaluation measured route selection. The separate [local fixture results](evidence.md) measure tool execution and retained semantics.

At the same revision, `pnpm context:verify` passed all 18 checks without skips with the pinned Codebase Memory 0.12.1 and RTK 1.2.1 executables. The suite exercised live stale-source rejection, graph scope, checkpoint expiry, isolated handoff, duplicate-dispatch prevention, exact RTK recovery, and authorization-hook propagation. The isolated RTK CLI corpus passed all 38 enabled cases with ripgrep, TypeScript and pnpm. It covered exact Unicode and structured output, no-match and failure exits, signal and timeout, and 30 independent recovery lanes.

Native RTK recall of ripgrep output without filenames changes the bytes, and long matching source lines can lose material text in recall. Use the documented raw path when either form requires exact evidence. Automatic Codex shell interception and live Gemini compatibility remain unqualified. The screenshot case checks route selection only. Per-profile routing and live tool receipts remain in the [rollout evidence](../verify-unified-context-rollout/evidence.md).

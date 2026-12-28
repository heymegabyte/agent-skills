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

## Cross-harness route selection

At revision `a2d0b5c4b468b16b46c0d67e811063d42d2fb88c`, macOS Claude Code 2.1.197 with `claude-sonnet-5` and Legion OpenCode 1.19.5 with the approved `litellm/deepseek-v4-pro` provider each returned 12 of 12 expected decisions. Both received the same case prompts, route IDs and canonical policy. The expected answers were withheld. Claude used its structured response tool with shell tools disabled. OpenCode used a deny-all invocation overlay and returned JSON text. Both exited 0. This adds two native profile observations to the prior Codex result.

The provider receipts count tokens differently. Claude reported 1,075 uncached input, 183,801 cache-read input, 189,245 cache-creation input and 4,776 output tokens across its turn, which used the structured response tool twice. OpenCode reported 2,973 input, 1,920 cache-read, 221 output and 3,828 reasoning tokens. These are routing observations under the native harnesses with their own request context and response mechanics. They do not support a matched cost or latency comparison.

On the same macOS host, Antigravity 1.5.22 listed four models but omitted the configured `gemini-4-carbon-high` identifier. The doctor returned `model-missing` and automatic interception `unqualified`. No Gemini provider turn ran, so Gemini has no routing score.

The same Antigravity 1.5.22 installation completed all 12 route selections with the catalogued `gemini-4-hydrogen-high` candidate. The CLI used plan mode, its terminal sandbox and a structured response schema in a disposable checkout. It exited 0. This is a score for the Hydrogen invocation. The configured fleet Carbon route still has no score.

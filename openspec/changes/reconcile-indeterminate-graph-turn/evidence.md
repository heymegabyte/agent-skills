The graph harness fixture started a real local graph broker and verified the terminal receipt was absent while the launcher ran. A controlled exit 37 produced one protected receipt only after the graph endpoint was removed. Replaying the consumed admission failed and preserved the original receipt.

The scheduled runner fixture simulated a lost coordinator response after a matching terminal receipt and again without one. Both paths preserved coordinator exit 1 and kept the disposable remote at its original commit. The first exposed the independently observed worker exit 37. The second marked the outcome indeterminate and advised reconciliation of the original admission before another dispatch. Replacing the terminal receipt's checkpoint with a foreign value made it unverifiable.

An absent receipt remains conservative evidence. A terminal receipt with a null exit establishes teardown only. This change records lifecycle evidence without choosing a new dispatch or producing a recovered worktree checkpoint for a timeout. The protected receipt also needs deployment through each live graph gateway runtime before it can supply live evidence.

## Packaged Ubuntu candidate

The candidate runtime at `45018a9e3ae7f4b7d7197f22b44940c7bb861094` was staged on Ubuntu. All 32 packaged files matched their Git SHA-256 values. A disposable loopback gateway loaded the candidate, passed authenticated health, and released its listener on shutdown. The pre-existing persistent Codex gateway and relay stayed active. A live provider-backed timeout with the candidate remains open.

The hosted [control-plane workflow](https://github.com/heymegabyte/agent-skills/actions/runs/46918322405) passed its unit tests and pinned RTK command-output contract at the staged revision.

### Provider-backed deadline

The disposable Ubuntu gateway ran revision `45018a9e3ae7f4b7d7197f22b44940c7bb861094` with the existing Codex subscription profile and provider relay. Run `3cb6e948-04f8-4daa-afe8-0029e8bf4680` executed its guarded graph query, wrote an in-progress report, and entered the deliberate `sleep 180`. The 125-second worker deadline ended the run. The coordinator exited 1 after 125.32 seconds. Its report classified the worker as terminal with a null worker exit code. Both protected receipts matched the original admission, and the graph endpoint and private worker home were gone.

The disposable remote stayed at seed commit `f00ea666314dffa903152bb8ad05e2e4247540fc`. The persistent gateway and relay remained active. [Interrupted handoff verification](../retain-terminal-interrupted-graph-context/evidence.md#replay-of-live-deadline-evidence).

## Persistent Ubuntu deployment readback

The running `emdash-graph-gateway.service` selected `45018a9e3ae7f4b7d7197f22b44940c7bb861094` in both its harness runtime and plugin path. All 32 files still matched their staged checksums, authenticated health passed, and the provider relay was active.

While provider-backed run `b67ad7e2-cea2-4fad-a4be-28af071c8965` was in flight, the admission was consumed and its terminal receipt was absent. After the run stopped, its protected mode-0600 receipt matched the admission and host graph receipt, reported exit 0 and remained after worker-home cleanup. The worker trace independently recorded one completed graph call and zero failed calls. The receipt SHA-256 was `36402e04209365c25e050be5dd20c019b409a1c45ac2dbc3ef14be05870cc1b0`. This independently verifies the persistent deployment and its receipt on a completed provider run. The timeout receipt was verified separately on the identical staged runtime.

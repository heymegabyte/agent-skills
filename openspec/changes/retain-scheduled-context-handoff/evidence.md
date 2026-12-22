The integration fixture used the existing scheduled runner and a disposable bare Git remote. A terminal Codex fixture reported exit 0, produced a worker bundle, and left its validated completion report in progress. The scheduler matched the host graph receipt, wrote a coordinator-owned evidence copy, and appended a context checkpoint to the durable graph run under the existing state lock. It rejected publication, and the remote remained at the seed commit.

The retained artifact uses the existing worktree fingerprint and context manifest. It records the retained checkout as observed after execution and flags an unreconciled worker bundle when present. The pre-dispatch graph metadata is omitted from this post-turn checkpoint. This avoids treating an earlier graph generation as evidence for post-turn source.

For read-only verification, prepare a private JSON request containing `statePath`, `stateDigest`, `checkout`, `checkpointId` and `evidencePath` from the run report's `retainedContext`, plus `repoId` from the report's project. Then run:

```sh
node --experimental-strip-types control-plane/openclaw-fleet/scheduled-graph.mjs verify-retained /absolute/request.json
```

The command returns the checkpoint ID and exact evidence digest after validating policy, expiry, worktree identity and evidence bytes. The fixture accepted both original inputs, rejected an extra byte in the evidence file, and rejected subsequent source edits. Code zero and a retained bundle never made the incomplete report eligible to publish. The checkpoint records handoff evidence and does not enqueue a new dispatch.

## Provider-backed handoff across hosts

The persistent Ubuntu Codex graph gateway accepted run `f8bfddfb-3687-4518-af2f-3b9fa1691d9c` from scheduler revision `0dadb4484e8719852a8bdfc4554d806dac5bdf45`. The authenticated worker returned the expected indexed symbol and Context Mode statistics in an intentional `in_progress` report. The provider exited 0 and the scheduler returned 1 after 75.18 seconds. The host graph receipt matched the admission. The disposable remote stayed at seed commit `fe7b445d11361b21f315c1208c21d48acf96213f`.

The Ubuntu verifier read retained checkpoint `sha256:e6bb1cdea5ec0108237bea1a4ade12bf99b2f5a75238ceb43ee70ecc9d3d89d1` and verified the exact evidence digest `4c964fe4c9ece455721f6b3e4d7939e5eb8c9034dbf374362e8ef98eb3671e6c`. The macOS verifier cloned the fixture Git bundle and loaded the copied durable state and coordinator evidence. It rejected direct resume from the foreign checkout and rejected one added byte in the report. Explicit portable rebinding produced checkpoint `sha256:2b0b3348d26b17d5952917b9d4e0419eafdb93827e3cae7c05df9930d8b44881`. Resume then verified the original report and launched zero tasks.

The private host archive `~/.local/share/emdash-graph-fleet/evidence/handoff-f8bfddfb-3687-4518-af2f-3b9fa1691d9c` retains the bounded evidence, Git bundle, state and verification receipts. Both disposable checkouts were removed after verifying their seed identity and clean status. This canary verifies an intentional exit-zero handoff on the persistent Codex scheduler path. It does not exercise timeout recovery or other task-runner adapters.

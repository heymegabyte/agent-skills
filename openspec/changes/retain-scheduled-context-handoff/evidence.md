The integration fixture used the existing scheduled runner and a disposable bare Git remote. A terminal Codex fixture reported exit 0, produced a worker bundle, and left its validated completion report in progress. The scheduler matched the host graph receipt, wrote a coordinator-owned evidence copy, and appended a context checkpoint to the durable graph run under the existing state lock. It rejected publication, and the remote remained at the seed commit.

The retained artifact uses the existing worktree fingerprint and context manifest. It records the retained checkout as observed after execution and flags an unreconciled worker bundle when present. The pre-dispatch graph metadata is omitted from this post-turn checkpoint. This avoids treating an earlier graph generation as evidence for post-turn source.

For read-only verification, prepare a private JSON request containing `statePath`, `checkout`, `checkpointId` and `evidencePath` from the run report's `retainedContext`, plus `repoId` from the report's project. Then run:

```sh
node --experimental-strip-types control-plane/openclaw-fleet/scheduled-graph.mjs verify-retained /absolute/request.json
```

The command returns the checkpoint ID and exact evidence digest after validating policy, expiry, worktree identity and evidence bytes. The fixture accepted both original inputs, rejected an extra byte in the evidence file, and rejected subsequent source edits. Code zero and a retained bundle never made the incomplete report eligible to publish. The checkpoint records handoff evidence and does not enqueue a new dispatch.

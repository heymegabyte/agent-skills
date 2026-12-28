# Recovery controls

Use the [durable execution runbook](DURABLE-EXECUTION.md) for persisted checkpoints, writer leases and integration. Apply the following PACE policy through the authorized host.

## Decide whether to retry

1. Check deadline, retry budget, circuit state, authorization and health in that order. Stop on an exhausted budget or unapproved fallback.
2. Reconcile any ambiguous side effect first. Compare the remote commit, release receipt or issue marker before repeating a write.
3. Respect provider cooldowns. A missing probe leaves health unknown. Keep the attempt ID and reason with the checkpoint.
4. On cancellation, propagate the checkpoint reference and request child shutdown. Confirm termination and reservation release within the configured grace period.
5. Record any unconfirmed release as a blocker. A timeout alone cannot establish that a worker has stopped.

## Replay exhausted work

- The host must persist a dead letter with the original operation key, attempt history, last checkpoint, owner and safe next action. Verify persistence before relying on it.
- Require a fresh authorized decision for replay. Reuse the stable key and inspect the prior outcome first. Never automatically replay exhausted work.
- For OpenSpec Paperclip reconciliation, check the exact `[openspec:<repo>:<changeId>]` marker. Stop on ambiguous matches or reads and preserve the original issue IDs.
- The [scheduler](../bin/swarm-execution-kernel.ts) records attempt outcomes. A failed receipt alone proves neither durable dead-letter storage nor Paperclip delivery.

## Exercise recovery offline

Use isolated fixtures or scratch resources for database restore, gateway loss, provider outage, runner loss and unavailable credentials. Record the objective, elapsed time, outcome and evidence digest. Avoid production databases, real credentials and active processes.

Run these regression checks from the repository root with Node 24 and installed dependencies.

```bash
node --test tests/run-recovery.test.ts tests/openspec-paperclip-sync.test.ts
```

These checks cover checkpoint replay and simulated Paperclip transport. A restore exercise separately requires a successful read of the expected data from the restored scratch copy.

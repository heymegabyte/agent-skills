# Checking writer ownership during recovery

## Operational contract

- Retain the lease ID returned by a successful claim. Supply it as `leaseId` on renewal
  and release. A supplied stale ID always fails. The ID is required once the same holder
  has held multiple generations for this repository.
- A repeated claim by the active holder returns the last claim or renewal receipt.
  Its recorded time stays unchanged. Call heartbeat explicitly to renew.
- A collision records the waiting claimant without changing expiry. Recovery replaces
  the expired generation in the same checkpoint as the new grant. A release by the
  recorded holder closes a lease without extending its lifetime.
- Record times in nondecreasing order within each repository. Resume at or after
  all recorded writer events. Independent repositories can interleave their clocks.
- Preserve the full state file when verification fails. Compare the disputed checkpoint
  with an independently retained good copy before restoring it. Do not remove history
  or rewrite checksums to manufacture a grant.

## Verification boundary

Replay starts with no leases. Each writer checkpoint contributes one command.
The verifier derives its effects through the same transition function used for new writes,
including both receipts for recovery. It compares the complete ordered lease and receipt
arrays at every step, including unrelated checkpoints. The comparison cost follows the
total history already present in the snapshot.

Version one records expiry in each lease snapshot. Replay can check its chronology and
consistency across steps. There is no separate record of the requested lifetime or
authenticated clock. A fully rewritten but internally consistent history requires external
evidence to detect. The ID check guards the local coordinator. A remote storage service
would need its own stale-write protection. The SQLite reservation covers cooperating
writers sharing the same local path. The tests do not simulate power loss.

## Section review

The ranges below refer to `3c60827b`. The [dispatch recovery checks](../bind-resumed-dispatch-attempts/design.md) also cover worker attempts and completion times. A writer lease ID and a worker attempt identify different operations.

### bin/orchestration-run-state.ts

- Lines 1–12. Keep runtime imports distinct from erased types. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 13–27. Separate ordered phases from task readiness and terminal status. [kubernetes.io](https://kubernetes.io/docs/concepts/workloads/controllers/job/).
- Lines 28–40. Track trigger context separately from lease identity and renewal times. [kubernetes.io](https://kubernetes.io/docs/reference/kubernetes-api/cluster-resources/lease-v1/).
- Lines 41–51. Record both claimant and holder for contested ownership. [kubernetes.io](https://kubernetes.io/docs/concepts/architecture/leases/).
- Lines 52–65. Keep worker attempts distinct from external release progress. [kubernetes.io](https://kubernetes.io/docs/concepts/workloads/controllers/job/).
- Lines 66–84. Capture the complete durable projection at a checkpoint. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 85–87. Keep phase evidence and writer history separate in the run envelope. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 88–99. Preserve the established key ordering and receipt digest exclusions. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 100–106. Copy assumption data into the new run. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 107–122. Check every assumption before allowing progress. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every).
- Lines 123–133. Start receipt replay at the same run and change identity. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 134–150. Restore the corresponding checkpoint data without sharing mutable arrays. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 151–168. Validate reconstructed transition and phase evidence digests. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 169–178. Bind dispatch identity to the run, task and task revision. [docs.aws.amazon.com](https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-idempotency.html).
- Lines 179–210. Count known prerequisites and reject cyclic graphs. [docs.python.org](https://docs.python.org/3/library/graphlib.html).
- Lines 211–222. Keep unknown dependencies waiting and propagate failed prerequisites. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 223–246. Copy evidence, tasks and writer events into the checkpoint payload. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 247–256. Use source revision, package and consumer to identify one release edge. [docs.aws.amazon.com](https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-idempotency.html).
- Lines 257–273. Keep unpublished packages blocked and preserve the next observation. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-view).
- Lines 274–302. Deduplicate references and recompute readiness after registration. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 303–333. Require allowed transitions and evidence for successful tasks. [kubernetes.io](https://kubernetes.io/docs/concepts/workloads/controllers/job/).
- Lines 334–351. Normalize maintenance coverage before checkpointing. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 352–376. Distinguish a covered trigger from unrelated maintenance. [docs.github.com](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).
- Lines 377–382. Validate recorded instants before ordering events. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 383–390. Keep the original lease and receipt identity inputs. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 391–400. Separate writer event inputs from the persisted projection. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 401–408. Reject unsafe lifetimes and unrepresentable expiry timestamps. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 409–419. Look up the latest observation for this repository alone. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/findLast).
- Lines 420–429. Use the prior holder and generation for derived receipt fields. [kubernetes.io](https://kubernetes.io/docs/reference/kubernetes-api/cluster-resources/lease-v1/).
- Lines 430–442. Return stored evidence for the holder and append a separate collision for a waiter. [docs.aws.amazon.com](https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-idempotency.html).
- Lines 443–453. Retire expired ownership in the same step as a replacement grant. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/leader-election).
- Lines 454–466. Check the active lease ID when a holder name has been reused. [martin.kleppmann.com](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html).
- Lines 467–479. Produce a checkpoint only when the writer history changes. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 480–498. Report current ownership separately from collision disposition. [kubernetes.io](https://kubernetes.io/docs/concepts/architecture/leases/).
- Lines 499–514. Keep renewal and release under the same holder checks. [kubernetes.io](https://kubernetes.io/docs/reference/kubernetes-api/cluster-resources/lease-v1/).
- Lines 515–528. Use the same claim operation for controlled competing writers. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 529–540. Create a private stable lock file and reject linked reservations. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 541–554. Reserve SQLite write access before examining the target and release on exit. [www.sqlite.org](https://www.sqlite.org/lang_transaction.html).
- Lines 555–563. Hold one reservation over read, validation and replacement. [nodejs.org](https://nodejs.org/api/sqlite.html).
- Lines 564–584. Serialize path-based claim, heartbeat and release through that reservation. [www.sqlite.org](https://www.sqlite.org/lockingv3.html).
- Lines 585–597. Identify centrally owned paths in the worker contract. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 598–608. Check task revision and return existing attempts before dispatch. [docs.aws.amazon.com](https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-idempotency.html).
- Lines 609–620. Bound the encoded brief and save the first running attempt. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 621–637. Require the current worker and applicable completion evidence. [kubernetes.io](https://kubernetes.io/docs/concepts/workloads/controllers/job/).
- Lines 638–653. Record a separate attempt when reassigning stalled work. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/redrive-executions.html).
- Lines 654–661. Keep the controlled dispatch set local to its process. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 662–678. Report resumed work and record context against a known task. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/redrive-executions.html).
- Lines 679–695. Recompute evidence references against the destination bytes. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 696–722. Recheck checkout identity around the context handoff. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 723–748. Keep context changes inside the snapshot reservation. [www.sqlite.org](https://www.sqlite.org/lang_transaction.html).
- Lines 749–768. Reject resume before recorded writer events as well as stale checkpoint identities. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 769–781. Require a current scope and evidence for each checkpointed task. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 782–791. Separate expired leases from ownership still safe to restore. [kubernetes.io](https://kubernetes.io/docs/concepts/architecture/leases/).
- Lines 792–804. Reject duplicate briefs and reuse completed receipts. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 805–819. Keep active attempts in flight until the stall threshold. [kubernetes.io](https://kubernetes.io/docs/concepts/workloads/controllers/job/).
- Lines 820–843. Preserve missing briefs and blocked work during dispatch. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/redrive-executions.html).
- Lines 844–857. Reject overlapping or malformed dispatch partitions. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 858–874. Recheck dependency readiness against current task identities. [docs.python.org](https://docs.python.org/3/library/graphlib.html).
- Lines 875–890. Verify the checkpoint chain and its final durable projection. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 891–904. Validate external release status and the corresponding next action. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-view).
- Lines 905–925. Check attempt sequencing, ownership, time and persisted brief size. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 926–936. Compare complete projections and require an attributable writer action. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 937–945. Recover the represented lifetime from the checkpoint and replay the command. [kubernetes.io](https://kubernetes.io/docs/reference/kubernetes-api/cluster-resources/lease-v1/).
- Lines 946–952. Reject historical divergence even if the final state appears consistent. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 953–967. Issue a phase receipt only after the expected predecessor. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 968–985. Check receipt lists including sparse entries before advancement. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every).
- Lines 986–1004. Narrow independent provider and dissent evidence before applying the gates. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 1005–1019. Require integration and review evidence before completion. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 1020–1026. Apply the schema and semantic verifier at snapshot boundaries. [json-schema.org](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 1027–1034. Revalidate the actual JSON representation before replacing the old state. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 1035–1044. Reject divergent histories and changes to the original run identity. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 1045–1059. Replace the state file from a temporary file in the same directory. [man7.org](https://man7.org/linux/man-pages/man2/rename.2.html).
- Lines 1060–1068. Keep saves under reservation and verify reads before returning state. [nodejs.org](https://nodejs.org/api/fs.html).

### tests/integration-writer-leases.test.ts

- Lines 1–26. Exercise the public in-memory and file-backed APIs. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 27–41. Verify one owner and a named waiting claimant. [kubernetes.io](https://kubernetes.io/docs/concepts/architecture/leases/).
- Lines 42–51. Require the actual holder for a renewal or release. [kubernetes.io](https://kubernetes.io/docs/reference/kubernetes-api/cluster-resources/lease-v1/).
- Lines 52–72. Round-trip recovered and released generations and clean the temporary directory. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 73–77. Compare aggregate outcomes against the controlled contract. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 78–85. Verify writer checkpoints across phase transitions. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 86–99. Observe serialized claims through the persisted state. [www.sqlite.org](https://www.sqlite.org/lang_transaction.html).
- Lines 100–105. Use deterministic millisecond offsets for expiry boundaries. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 106–117. Require the existing receipt before and after a competing claim. [docs.aws.amazon.com](https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-idempotency.html).
- Lines 118–132. Test per-repository time ordering across release and reacquisition. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/leader-election).
- Lines 133–140. Exclude padded identities and years outside the snapshot format. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 141–159. Recompute checksums so negative controls reach semantic validation. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 160–179. Reject missing, reordered, backdated and misattributed writer evidence. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 180–191. Read back the unchanged file after a rejected claim. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 192–207. Test delayed requests from the same holder under an earlier lease ID. [martin.kleppmann.com](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html).
- Lines 208–218. Check restoration at acquisition and exactly at expiry. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/redrive-executions.html).
- Lines 219–235. Demonstrate that failed mutations release the lock for a valid renewal and release. [nodejs.org](https://nodejs.org/api/sqlite.html).

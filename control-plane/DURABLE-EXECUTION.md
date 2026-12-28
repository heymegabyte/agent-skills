# Durable execution and integration runbook

This runbook describes how operators use the implemented orchestration primitives. The implementation remains authoritative: [`orchestration-run-state.ts`](../bin/orchestration-run-state.ts) owns state, leases, dispatch, checkpoints and resume; [`git-reconciliation.ts`](../bin/git-reconciliation.ts) owns clean-worktree integration. This document does not duplicate their algorithms.

## Bounded task briefs and ownership

Register each task with `registerDurableTask` before dispatch. Its immutable identity is the run ID, task ID and task digest; its owner and dependencies are explicit. `dispatchReadyTaskInRun` accepts a bounded brief containing an objective, owned paths, acceptance commands and evidence references. Empty or oversized briefs fail closed.

Independent tasks whose dependencies are ready may run concurrently. Shared schemas, lockfiles, workflows, changesets and release paths remain with the central integration owner. Overlapping ownership is serialized before launch; a worker must not broaden its paths conversationally.

State transitions are:

```text
pending + ready -> running -> succeeded with evidence
pending -> blocked
running -> failed | blocked
running + stale heartbeat -> stalled -> running as the next attempt
```

Terminal work is never relaunched. A duplicate event returns the existing running execution or reuses the completed receipt.

## Integration-writer lease

Before repository integration, call `claimRepositoryIntegrationWriterLease` or its path-backed atomic variant. At most one active lease exists per repository in a shared run state. Use the same authoritative state path for competing writers. Independent copies cannot coordinate leases.

```text
unclaimed -> active generation 1
active + holder heartbeat -> active with renewed expiry
active + other claimant -> collision receipt + recoverable waiter
expired -> recovered old generation + active next generation
active + holder release -> released
```

Claims, heartbeats and releases use the state digest as optimistic concurrency control. Path-backed operations also use an exclusive lock and atomic rename. A collision receipt names the repository, claimant, holder, lease, generation and timestamp. Never bypass a collision by writing directly to the integration worktree.

## Checkpoint, interruption and exact resume

Every governed mutation appends a digest-bound checkpoint with task, maintenance, lease, dispatch and evidence snapshots. Persist through `saveRunState`; it writes a private temporary file and atomically renames it. A fresh coordinator loads through `loadRunState`, which checks internal consistency. Keep the expected digest and latest checkpoint ID in an independent trusted receipt.

Call `resumeRunFromCheckpoint` with the exact state digest and latest checkpoint ID. Resume dispositions are deliberately distinct:

- completed receipts are reused;
- fresh running work remains in flight;
- stale work launches only with an explicit reassignment worker and persisted brief;
- pending work launches only when ready and its bounded brief is available;
- dependency, missing-brief and external-release edges remain blockers;
- unexpired writer leases are restored, while expired leases are only reported recoverable.

Resume does not invent evidence, a worker, a brief or release completion.

File-backed coordinators can use `recordContextCheckpointAtPath`, `rebindContextCheckpointAtPath`, and `resumeRunFromCheckpointAtPath` for context-bearing runs. These share the writer lock and atomic state write. Use the current digest to record and the latest checkpoint ID to rebind. Resume requires both from the same receipt. Supply the destination checkout and evidence resolver from trusted host configuration. A failed scope or evidence check leaves the durable state unchanged. A successful resume persists its dispatch decision before the caller acts on it.

## Worker handoff

A worker handoff contains the dispatch ID, task digest, owner, owned paths, attempt, changed paths, acceptance receipt references and current checkpoint ID. The coordinator rejects a handoff whose digest, owner or paths differ from the frozen brief. Completed evidence is appended before downstream readiness changes.

If a worker stops responding, preserve its worktree and checkpoint. Reassign through `reassignStalledTaskDispatch`; do not create a second active execution. Shared paths return to the central integration owner.

## Clean-worktree Git reconciliation

The edit checkout may be dirty and is never rebased, reset, stashed or blanket-staged by this workflow.

1. `prepareReconciliationWorktree` fetches current remote main and creates a clean detached worktree.
2. `replayTaskCommits` cherry-picks only explicit full task commit SHAs.
3. `affectedChecks` derives the checks invalidated by the actual changed paths.
4. Verification records the exact integration commit as the tested commit.
5. `planTestedTreePush` re-observes remote main and produces a normal push plan without force flags.
6. `executeTestedTreePush` pushes only when worktree HEAD equals the tested commit and remote main has not advanced.
7. `observeRemoteAndCi` closes delivery only when the remote SHA equals the tested commit and the supplied CI status is `success` for that same commit. Missing CI remains blocked in this helper. Keep local checks separate and never manufacture a CI result.

If remote main advances, discard no work: create a new clean reconciliation worktree, replay the same task commits, and rerun invalidated checks. A cherry-pick conflict records only the unresolved paths and aborts the replay cleanly.

## Failure recovery

| Failure | Preserved state | Next action |
|---|---|---|
| Duplicate dispatch | Existing execution or completed receipt | Reuse it; do not launch |
| Writer collision | Waiting claimant and collision receipt | Wait for release/expiry |
| Expired writer | Prior generation marked recoverable | Claim a new generation under policy |
| Coordinator interruption | Atomic checkpoint and worker worktrees | Load, validate and resume exact next actions |
| Missing worker brief | Explicit blocked edge | Reconstruct from the frozen task contract |
| Stalled worker | Prior attempt and worktree | Reassign once with an explicit worker |
| Task patch conflict | Task commits and conflicted path list | Resolve task-owned paths against current main |
| Remote main advanced | Tested commit and observed remote SHA | Reconcile again; never force-push |
| CI pending/failing | Remote SHA and CI observation | Wait or repair before delivery claims |

### Recover a rejected worker snapshot

Read the failed attempt in `SwarmIntegrationError.executions`. A throttle
receipt gives the provider's cooldown and may have no worker checkout.
A snapshot rejection identifies a Git commit. The local host adapter pins
the failed worker HEAD under `refs/recovery/workers/<commit>`. For custom
hosts, preserve the exact commit before removing the detached worker. Record
the frozen base from the attempt and the owner from the contract. Keep the
worktree if it contains unpublished working-tree edits.

```sh
(
  set -eu
  ref="refs/recovery/${run_id:?}/${node_id:?}/${attempt:?}"
  git check-ref-format "$ref"
  for oid in "${snapshot:?}" "${frozen_base:?}"; do
    resolved=$(git rev-parse --verify --end-of-options "$oid^{commit}")
    test "$resolved" = "$oid"
  done
  git update-ref "$ref" "$snapshot" ""
  git diff --name-only --no-renames "$frozen_base" "$snapshot" --
  git diff --check "$frozen_base" "$snapshot" --
)
```

Use full commit IDs from the receipt and trusted identifiers. The empty old value makes the reference create-only. Stop on any failure and inspect an existing reference before reusing it. A whitespace failure leaves the new recovery reference intact.

Compare the listed paths against the original ownership boundary. Give the
owner the rejection and the preserved commit. For a corrected attempt, run
the frozen acceptance checks against its new clean Git snapshot and integrate
through the ordinary verified path. If another node already integrated,
retain its integration receipt and any saved reuse proposal.

## Executable simulations

The simulations use temporary state files, worktrees and local bare Git remotes. They do not contact or push to production repositories.

```bash
node --experimental-strip-types --test \
  tests/orchestration-run-state-durability.test.ts \
  tests/integration-writer-leases.test.ts \
  tests/idempotent-task-dispatch.test.ts \
  tests/exact-resume.test.ts \
  tests/maintenance-recursion-guards.test.ts \
  tests/git-reconciliation.test.ts
```

Expected result: every simulation passes. A skipped, blocked or unavailable external observation is not a pass and must retain its exact next action.

### Task-scoped fleet graph registration

For a context-bearing task, the trusted launcher can provide `EMDASH_CONTEXT_GRAPH_BINDING` as JSON with `node`, `binary`, `statePath`, `taskId`, `checkpointId`, `repoId`, and `checkout`. Use absolute paths for the two executables, run-state file and checkout. The launcher compares the checkout to the worker workspace and consumes the binding before spawning the client. The Codex subscription route replaces the standard Codebase Memory registration. Claude adds the guarded server to strict MCP configuration. The strict OpenCode route adds it to the pinned operator profile overlay and preserves the operator’s permissions. The selected skills checkout must contain `bin/context-graph-mcp.ts`. Supply this binding from the host task coordinator and keep it out of worker prompts.

Generate the binding from the current durable state before launching the worker. The command verifies the checkpoint scope, policy and expiry against the selected checkout.

```bash
EMDASH_CONTEXT_GRAPH_BINDING=$(node --experimental-strip-types bin/context-graph-query.ts \
  --binding "$CBM_BINARY" "$RUN_STATE" "$TASK_ID" "$REPO_ID" "$WORKTREE") || exit 1
export EMDASH_CONTEXT_GRAPH_BINDING
```

A coordinator can also set `EMDASH_CONTEXT_GRAPH_REQUEST` with `binary`, `statePath`, `taskId`, and `repoId`. The launcher derives the binding against the selected worker checkout before starting the child. It rejects a stale request and removes the request from the child environment. Supply one request or precomputed binding per turn through the trusted coordinator. A gateway service pin establishes runtime availability. A per-task dispatch still needs its own trusted binding.

When staging a revision-pinned OpenClaw gateway bundle, include `config/context-graph-runtime.json` and each path listed in its `files` array from the same commit as the launcher. The existing runtime bundle doctor verifies the graph files whenever the selected revision contains the manifest. Older revision bundles remain verifiable under their own inventory.

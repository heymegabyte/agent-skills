import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { z } from 'zod/v4';

import * as runState from '../bin/orchestration-run-state.ts';
import { runBoundedImprovementRounds } from '../bin/recursive-improvement.ts';

const id = z.string().min(1);
const ids = z.array(id);
const commit = z.string().regex(/^(?!0+$)[0-9a-f]{40}$/);
const score = z.number().min(0).max(1);
const candidate = z.strictObject({
  title: id, evidence: score, expectedValue: score, novelty: score,
  reversibility: score, verifiability: score, cost: z.number().nonnegative(), risk: score,
});
function scenario<I extends z.ZodType, E extends z.ZodType>(name: string, operation: string, input: I, expected: E) {
  return z.strictObject({ id: z.literal(name), operation: z.literal(operation), input, expected });
}

const contract = z.strictObject({
  schemaVersion: z.literal(1),
  scenarios: z.tuple([
    scenario('duplicate-dispatch', 'dispatchReadyTask',
      z.strictObject({ runId: id, taskId: id, taskDigest: z.string().regex(/^sha256:[0-9a-f]{64}$/) }),
      z.strictObject({ launchCount: z.literal(1), secondDisposition: z.literal('existing-execution') })),
    scenario('competing-integration-writers', 'claimIntegrationWriterLease',
      z.strictObject({ repository: id, claimants: z.tuple([id, id]), now: z.iso.datetime() }),
      z.strictObject({ granted: z.literal(1), waiting: z.literal(1), collisionReceipt: z.literal(true) })),
    scenario('interruption-resume', 'resumeReadyTasks',
      z.strictObject({ completedDispatchIds: ids.nonempty(), unfinishedReadyDispatchIds: ids.nonempty(), blockedDispatchIds: ids.nonempty() }),
      z.strictObject({ reused: ids, launched: ids, preservedBlocked: ids })),
    scenario('maintenance-recursion', 'admitMaintenanceTrigger',
      z.strictObject({ triggerId: id, recursionDepth: z.int().nonnegative(), seenTriggerIds: ids }),
      z.strictObject({ admitted: z.literal(false), reason: z.literal('equivalent-trigger-covered') })),
    scenario('blocked-release', 'recordExternalDeliveryEdge',
      z.strictObject({ sourceCommit: commit, package: id, publishedVersion: z.null(), consumer: id }),
      z.strictObject({ status: z.literal('blocked'), nextAction: z.literal('observe-published-version'), resumable: z.literal(true) })),
    scenario('exact-git-traceability', 'recordGitIntegration',
      z.strictObject({ testedTree: commit, localCommit: commit, remoteCommit: commit }),
      z.strictObject({ complete: z.literal(false), reason: z.literal('remote-commit-mismatch') })),
    scenario('two-refreshed-no-winner-rounds', 'runBoundedImprovementRounds',
      z.strictObject({ initialCandidates: z.array(candidate).nonempty(), refreshedCandidates: z.array(candidate) }),
      z.strictObject({ rounds: z.literal(3), refreshes: z.literal(2), terminated: z.literal(true), reason: z.literal('two-refreshed-no-winner-rounds') })),
  ]),
});
const source = new URL('../fixtures/orchestration/operational-contract/durability-scenarios.json', import.meta.url);
const fixture = contract.parse(JSON.parse(readFileSync(source, 'utf8')));
const [duplicate, writers, interruption, maintenance, release, integration, convergence] = fixture.scenarios;

test('controlled scenarios reject missing, duplicate, extra and misbound operations', () => {
  const cases = fixture.scenarios;
  for (const scenarios of [cases.slice(1), [...cases, duplicate], [writers, ...cases.slice(1)],
    [{ ...duplicate, operation: 'resumeReadyTasks' }, ...cases.slice(1)]]) {
    assert.equal(contract.safeParse({ ...fixture, scenarios }).success, false);
  }
  assert.equal(contract.safeParse({ ...fixture, schemaVersion: 2 }).success, false);
});

test('duplicate dispatch returns the existing execution instead of launching twice', () => {
  const first = runState.dispatchReadyTask(duplicate.input);
  const second = runState.dispatchReadyTask(duplicate.input);
  assert.equal(first.disposition, 'launched');
  assert.equal(second.launched, false);
  assert.deepEqual({ launchCount: Number(first.launched) + Number(second.launched), secondDisposition: second.disposition }, duplicate.expected);
});

test('competing integration writers produce one lease holder and a recoverable waiter', () => {
  const { granted, waiting, collisionReceipt } = runState.claimIntegrationWriterLease(writers.input);
  assert.deepEqual({ granted, waiting, collisionReceipt: collisionReceipt?.kind === 'collision' }, writers.expected);
  assert.equal(collisionReceipt?.repository, writers.input.repository);
  assert.equal(collisionReceipt?.holderRunId, writers.input.claimants[0]);
  assert.equal(collisionReceipt?.claimantRunId, writers.input.claimants[1]);
});

test('interruption resumes only unfinished ready work and reuses completed receipts', () => {
  assert.deepEqual(runState.resumeReadyTasks(interruption.input), interruption.expected);
});

test('an equivalent maintenance trigger is suppressed without blocking unrelated work', () => {
  assert.deepEqual(runState.admitMaintenanceTrigger(maintenance.input), maintenance.expected);
  assert.equal(runState.admitMaintenanceTrigger({ ...maintenance.input, triggerId: 'other:revision-b' }).admitted, true);
});

test('an unpublished shared package preserves the exact resumable release edge', () => {
  assert.deepEqual(runState.recordExternalDeliveryEdge(release.input), release.expected);
});

test('Git delivery remains incomplete when tested, local, and remote commits differ', () => {
  assert.deepEqual(runState.recordGitIntegration(integration.input), integration.expected);
});

test('improvement convergence requires two refreshed no-winner rounds', () => {
  let refreshes = 0;
  const result = runBoundedImprovementRounds(convergence.input.initialCandidates, () => {
    refreshes += 1;
    return convergence.input.refreshedCandidates;
  }, { confidenceFloor: 0.7, valueFloor: 0.6, maxCost: 1, maxWip: 1 }, 4);
  assert.equal(result.ledger[0]?.accepted, true);
  assert.deepEqual({ rounds: result.rounds, refreshes, terminated: result.terminated, reason: result.reason }, convergence.expected);
});

test('resume rejects ambiguous dispatch partitions before returning a launch list', () => {
  for (const unfinishedReadyDispatchIds of [['done'], ['blocked'], ['dup', 'dup'], [''], [' space'], Array<string>(1)]) {
    assert.throws(() => runState.resumeReadyTasks({
      completedDispatchIds: ['done'], unfinishedReadyDispatchIds, blockedDispatchIds: ['blocked'],
    }), /dispatch/i);
  }
});

test('checkpoint resume rejects conflicting briefs and keeps the coordinator as ownership authority', () => {
  const now = '2026-11-25T13:00:00.000Z';
  const { runId, taskId, taskDigest } = duplicate.input;
  const state = runState.registerDurableTask(runState.createRunState(runId, 'controlled-resume'),
    { taskId, taskDigest, owner: 'worker' }, now);
  const brief = { taskId, taskDigest, workerId: 'worker', centralOwner: 'coordinator', objective: 'Verify dispatch',
    ownedPaths: ['src/test.ts'], acceptance: ['test'], now };
  const resume = (readyBriefs: runState.ReadyTaskDispatchInput[]) => runState.resumeRunFromCheckpoint(state, {
    expectedStateDigest: state.stateDigest, expectedCheckpointId: state.checkpoints.at(-1)!.checkpointId,
    now, stallAfterMs: 1000, centralOwner: 'coordinator', readyBriefs,
  });
  assert.throws(() => resume([brief, { ...brief, workerId: 'other' }]), /duplicate ready brief/);
  assert.throws(() => resume([{ ...brief, centralOwner: 'worker', ownedPaths: ['schemas/example.json'] }]), /central integration owner/);
  assert.equal(resume([brief]).launched.length, 1);
  assert.equal(state.dispatchExecutions.length, 0);
});

test('empty evidence cannot advance the run and invalid recursion depth cannot admit work', () => {
  const initial = runState.createRunState('check-receipts', 'recovery');
  const inventory = runState.transitionRun(initial, 'estate-inventory', { inventory: { entries: ['repo'] } });
  for (const research of [[null], [{}], [' '], Array(1), ['real', false]]) {
    assert.throws(() => runState.transitionRun(inventory, 'research', { research }), /research receipts/);
  }
  for (const recursionDepth of [-1, 1.5, Number.NaN]) {
    assert.throws(() => runState.admitMaintenanceTrigger({ ...maintenance.input, recursionDepth }), /depth/);
  }
});

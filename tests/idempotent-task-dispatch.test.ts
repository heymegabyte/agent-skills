import { fixtureResponsibilities } from './fixtures/responsibility-receipts.ts';
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  completeTaskDispatch,
  createRunState,
  digest,
  dispatchReadyTaskInRun,
  reassignStalledTaskDispatch,
  registerDurableTask,
  requiresCentralOwnership,
  resumeRunFromCheckpoint,
  transitionDurableTask,
  transitionRun,
  verifyRunState,
} from '../bin/orchestration-run-state.ts';

const taskA = digest({ task: 'a' });
const taskB = digest({ task: 'b' });
const baseInput = (taskId: string, taskDigest: string, workerId: string, now: string) => ({
  taskId, taskDigest, workerId, centralOwner: 'integration-writer', objective: `Implement ${taskId}`,
  ownedPaths: [`src/${taskId}.ts`], acceptance: [`node --test ${taskId}`], evidenceRefs: [`contract:${taskId}`], now,
});

test('duplicate event returns the existing execution without a second launch', () => {
  const registered = registerDurableTask(createRunState('run-dispatch', 'dispatch'), { taskId: 'a', taskDigest: taskA, owner: 'worker-a' });
  const first = dispatchReadyTaskInRun(registered, baseInput('a', taskA, 'worker-a', '2026-11-25T12:00:00.000Z'));
  const second = dispatchReadyTaskInRun(first.state, baseInput('a', taskA, 'worker-a', '2026-11-25T12:00:01.000Z'));
  assert.equal(first.launched, true);
  assert.equal(second.launched, false);
  assert.equal(second.disposition, 'existing-execution');
  assert.equal(second.state.dispatchExecutions.length, 1);
});

test('completed receipt is reused by duplicate delivery', () => {
  const registered = registerDurableTask(createRunState('run-complete', 'dispatch'), { taskId: 'a', taskDigest: taskA, owner: 'worker-a' });
  const launched = dispatchReadyTaskInRun(registered, baseInput('a', taskA, 'worker-a', '2026-11-25T12:00:00.000Z'));
  const completed = completeTaskDispatch(launched.state, { dispatchId: launched.execution.dispatchId, workerId: 'worker-a', receiptRef: 'test:a:pass', ...fixtureResponsibilities('docs:a:pass', 'learning:a:pass', '2026-11-25T12:00:10.000Z'), now: '2026-11-25T12:00:10.000Z' });
  const duplicate = dispatchReadyTaskInRun(completed, baseInput('a', taskA, 'worker-a', '2026-11-25T12:00:11.000Z'));
  assert.equal(duplicate.launched, false);
  assert.equal(duplicate.disposition, 'completed-receipt-reused');
  assert.equal(duplicate.execution.completedReceiptRef, 'test:a:pass');
});

test('independent ready tasks dispatch in the same wave', () => {
  let state = createRunState('run-wave', 'dispatch');
  state = registerDurableTask(state, { taskId: 'a', taskDigest: taskA, owner: 'worker-a' });
  state = registerDurableTask(state, { taskId: 'b', taskDigest: taskB, owner: 'worker-b' });
  const a = dispatchReadyTaskInRun(state, baseInput('a', taskA, 'worker-a', '2026-11-25T12:00:00.000Z'));
  const b = dispatchReadyTaskInRun(a.state, baseInput('b', taskB, 'worker-b', '2026-11-25T12:00:00.000Z'));
  assert.equal(b.state.dispatchExecutions.filter((execution) => execution.status === 'running').length, 2);
  assert.doesNotThrow(() => verifyRunState(b.state));
});

test('shared schemas, lockfiles, workflows, and releases remain centrally owned', () => {
  for (const path of ['schemas/run.json', 'pnpm-lock.yaml', '.github/workflows/release.yml', '.changeset/next.md', 'releases/v1.json']) assert.equal(requiresCentralOwnership(path), true, path);
  let state = registerDurableTask(createRunState('run-central', 'dispatch'), { taskId: 'a', taskDigest: taskA, owner: 'integration-writer' });
  const input = { ...baseInput('a', taskA, 'worker-a', '2026-11-25T12:00:00.000Z'), ownedPaths: ['schemas/run.json'] };
  assert.throws(() => dispatchReadyTaskInRun(state, input), /central integration owner/);
  const central = dispatchReadyTaskInRun(state, { ...input, workerId: 'integration-writer' });
  assert.equal(central.launched, true);
});

test('worker briefs are bounded and stalled work reassigns without duplicate active execution', () => {
  const state = registerDurableTask(createRunState('run-reassign', 'dispatch'), { taskId: 'a', taskDigest: taskA, owner: 'worker-a' });
  assert.throws(() => dispatchReadyTaskInRun(state, { ...baseInput('a', taskA, 'worker-a', '2026-11-25T12:00:00.000Z'), objective: 'x'.repeat(1000), maxBriefBytes: 100 }), /exceeds configured byte bound/);
  const launched = dispatchReadyTaskInRun(state, baseInput('a', taskA, 'worker-a', '2026-11-25T12:00:00.000Z'));
  assert.throws(() => reassignStalledTaskDispatch(launched.state, { dispatchId: launched.execution.dispatchId, newWorkerId: 'worker-b', centralOwner: 'integration-writer', now: '2026-11-25T12:00:01.000Z', stallAfterMs: 10_000 }), /not stalled/);
  const reassigned = reassignStalledTaskDispatch(launched.state, { dispatchId: launched.execution.dispatchId, newWorkerId: 'worker-b', centralOwner: 'integration-writer', now: '2026-11-25T12:00:20.000Z', stallAfterMs: 10_000 });
  assert.equal(reassigned.execution.attempt, 2);
  assert.equal(reassigned.state.dispatchExecutions.filter((execution) => execution.status === 'running').length, 1);
  assert.equal(reassigned.state.dispatchExecutions.filter((execution) => execution.status === 'stalled').length, 1);
});

test('dependency DAG blocks downstream dispatch until completion evidence exists', () => {
  let state = createRunState('run-dag', 'dispatch');
  state = registerDurableTask(state, { taskId: 'a', taskDigest: taskA, owner: 'worker-a' });
  state = registerDurableTask(state, { taskId: 'b', taskDigest: taskB, owner: 'worker-b', dependsOn: ['a'] });
  assert.throws(() => dispatchReadyTaskInRun(state, baseInput('b', taskB, 'worker-b', '2026-11-25T12:00:00.000Z')), /not ready/);
  const a = dispatchReadyTaskInRun(state, baseInput('a', taskA, 'worker-a', '2026-11-25T12:00:01.000Z'));
  state = completeTaskDispatch(a.state, { dispatchId: a.execution.dispatchId, workerId: 'worker-a', receiptRef: 'test:a:pass', ...fixtureResponsibilities('docs:a:pass', 'learning:a:pass', '2026-11-25T12:00:02.000Z'), now: '2026-11-25T12:00:02.000Z' });
  const b = dispatchReadyTaskInRun(state, baseInput('b', taskB, 'worker-b', '2026-11-25T12:00:03.000Z'));
  assert.equal(b.launched, true);
});

test('a phase receipt cannot predate the checkpoint it consumes', () => {
  const now = '2026-11-25T12:00:00.000Z';
  const state = registerDurableTask(createRunState('run', 'change'), { taskId: 'a', taskDigest: taskA, owner: 'worker' }, now);
  const input = { inventory: { entries: ['repo'] } };
  assert.throws(() => transitionRun(state, 'estate-inventory', input, '2026-11-24T12:00:00Z'), /predates/);
  verifyRunState(transitionRun(state, 'estate-inventory', input, now));
});

test('managed dispatch completion requires the worker receipt and a bounded brief', () => {
  const now = '2026-11-25T12:00:00.000Z';
  const state = registerDurableTask(createRunState('run', 'change'), { taskId: 'a', taskDigest: taskA, owner: 'worker' }, now);
  const input = baseInput('a', taskA, 'worker', now);
  for (const invalid of [{ acceptance: [' '] }, { ownedPaths: [''] }, { evidenceRefs: [' '] },
    { maxBriefBytes: NaN }, { maxBriefBytes: 16_385 }, { maxBriefBytes: 30_000, objective: 'a'.repeat(17_000) }]) {
    assert.throws(() => dispatchReadyTaskInRun(state, { ...input, ...invalid }), /brief/);
  }
  const active = dispatchReadyTaskInRun(state, input);
  assert.throws(() => transitionDurableTask(active.state, 'a', 'succeeded', ['fake'], now), /dispatch/);
  verifyRunState(completeTaskDispatch(active.state, { dispatchId: active.execution.dispatchId, workerId: 'worker', receiptRef: 'verified', ...fixtureResponsibilities('docs', 'learning', now), now }));
});

test('active dispatches exclude exact and nested ownership until completion', () => {
  const now = '2026-11-25T12:00:00.000Z';
  let state = createRunState('ownership', 'dispatch');
  state = registerDurableTask(state, { taskId: 'a', taskDigest: taskA, owner: 'worker-a' }, now);
  state = registerDurableTask(state, { taskId: 'b', taskDigest: taskB, owner: 'worker-b' }, now);
  const first = dispatchReadyTaskInRun(state, { ...baseInput('a', taskA, 'worker-a', now), ownedPaths: ['src/lib'] });
  const second = baseInput('b', taskB, 'worker-b', now);
  for (const path of ['src/lib', 'src', 'src/lib/b.ts']) {
    assert.throws(() => dispatchReadyTaskInRun(first.state, { ...second, ownedPaths: [path] }), /ownership collision/);
  }
  for (const path of ['src/./lib', 'src//lib', '../src', '/src', 'C:/src', 'src\\lib']) {
    assert.throws(() => dispatchReadyTaskInRun(first.state, { ...second, ownedPaths: [path] }), /owned path/);
  }
  assert.equal(first.state.dispatchExecutions.length, 1);
  const finished = completeTaskDispatch(first.state, {
    dispatchId: first.execution.dispatchId, workerId: 'worker-a', receiptRef: 'receipt:a',
    ...fixtureResponsibilities('docs:a', 'learning:a', now), now,
  });
  const next = dispatchReadyTaskInRun(finished, { ...second, ownedPaths: ['src/lib/b.ts'] });
  assert.equal(next.launched, true);
  verifyRunState(next.state);
});

test('resume holds a conflicting brief, continues disjoint work and rejects overlapping saved claims', () => {
  const now = '2026-11-25T12:00:00.000Z';
  const tasks = ['a', 'b', 'c'].map(id => baseInput(id, digest({ task: id }), 'worker-' + id, now));
  let state = createRunState('resume-ownership', 'dispatch');
  for (const { taskId, taskDigest, workerId } of tasks) {
    state = registerDurableTask(state, { taskId, taskDigest, owner: workerId }, now);
  }
  tasks[0].ownedPaths = ['src/lib'];
  tasks[1].ownedPaths = ['src/lib/b.ts'];
  tasks[2].ownedPaths = ['src/library/c.ts'];
  const result = resumeRunFromCheckpoint(state, {
    expectedStateDigest: state.stateDigest, expectedCheckpointId: state.checkpoints.at(-1)!.checkpointId,
    now, stallAfterMs: 10000, centralOwner: 'integration-writer', readyBriefs: tasks,
  });
  const [a, b, c] = state.taskStates;
  assert.deepEqual(result.launched, [a.dispatchId, c.dispatchId]);
  assert.deepEqual(result.preservedBlocked, ['ownership-collision:' + b.dispatchId]);
  assert.equal(result.state.taskStates[1].status, 'pending');
  verifyRunState(result.state);

  const copy = structuredClone(result.state);
  const last = copy.checkpoints.at(-1)!;
  last.dispatchExecutions[1].brief.ownedPaths = ['src/lib/other.ts'];
  copy.dispatchExecutions = structuredClone(last.dispatchExecutions);
  const { checkpointId, ...checkpoint } = last;
  last.checkpointId = digest(checkpoint);
  const { stateDigest, ...payload } = copy;
  assert.throws(() => verifyRunState({ ...payload, stateDigest: digest(payload) }), /ownership collision/);
});

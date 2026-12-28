import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import * as run from '../bin/orchestration-run-state.ts';

const time = '2026-11-25T12:00:00Z';
const later = '2026-11-25T12:05:00Z';
const initial = () => run.createRunState('recovery', 'fixture');
function add(state: run.RunState, taskId: string, dependsOn: string[] = []) {
  return run.registerDurableTask(state, { taskId, taskDigest: run.digest(taskId), owner: 'owner', dependsOn }, time);
}
function file(t: TestContext) {
  const home = fs.mkdtempSync(join(tmpdir(), 'orchestration-recovery-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return join(home, 'run.json');
}
const lease = { repository: 'repo', claimantRunId: 'worker', now: time, ttlMs: 60000 };
const edge = { sourceCommit: 'a'.repeat(40), package: 'lib', publishedVersion: null, consumer: 'site', recordedAt: time };

test('resume persists a stalled reassignment and never relaunches a fresh attempt', t => {
  const path = file(t);
  const { state, execution } = run.dispatchReadyTaskInRun(add(initial(), 'a'), {
    taskId: 'a', taskDigest: run.digest('a'), workerId: 'first', centralOwner: 'owner',
    objective: 'Perform a', ownedPaths: ['a.ts'], acceptance: ['Test a'], now: time,
  });
  run.saveRunState(path, state);
  const options = { now: later, stallAfterMs: 30000, centralOwner: 'owner',
    expectedStateDigest: state.stateDigest, expectedCheckpointId: state.checkpoints.at(-1)!.checkpointId,
    reassignmentWorkers: { [execution.dispatchId]: 'second' } };
  const result = run.resumeRunFromCheckpointAtPath(path, options);
  const saved = run.loadRunState(path);
  assert.deepEqual(saved, result.state);
  assert.deepEqual(saved.dispatchExecutions.map(row => [row.workerId, row.status]), [['first','stalled'],['second','running']]);
  const again = run.resumeRunFromCheckpointAtPath(path, { ...options, expectedStateDigest: saved.stateDigest,
    expectedCheckpointId: saved.checkpoints.at(-1)!.checkpointId });
  assert.deepEqual(again.inFlight, [execution.dispatchId]);
  assert.deepEqual(again.launched, []);
});

test('blocked publication survives resume, alongside caller blockers', () => {
  const blocked = run.recordExternalDeliveryEdgeInRun(initial(), edge);
  const { state } = run.recordExternalDeliveryEdgeInRun(blocked.state, { ...edge, package: 'other', publishedVersion: '1' });
  const result = run.resumeRunFromCheckpoint(state, { now: later, stallAfterMs: 30000, centralOwner: 'owner',
    expectedStateDigest: state.stateDigest, expectedCheckpointId: state.checkpoints.at(-1)!.checkpointId,
    blockedExternalEdges: ['manual'] });
  assert.deepEqual(new Set(result.preservedBlocked), new Set(['manual', blocked.edge.edgeId]));
});

test('blank release versions do not mean ready', () => {
  assert.throws(() => run.recordExternalDeliveryEdgeInRun(initial(), { ...edge, publishedVersion: '  ' }), /version/);
});

test('only explicit assumption permission allows progress', () => {
  const entry = { id: 'a', assumption: 'offline', basis: 'fixture', confidence: 0.5, consequence: 'skip rollout',
    reversibility: 'irreversible', correctionScope: 'project', progressAllowed: false, evidenceIds: ['fixture'] } as const;
  for (const resolutionState of ['rejected','accepted-for-progress','unresolved'] as const) {
    assert.equal(run.assumptionsPermitProgress([{ ...entry, evidenceIds: ['fixture'], resolutionState }]), false);
  }
});

test('forward references are legal but a multi-hop dependency cycle is not', () => {
  const waiting = add(add(initial(), 'a', ['b']), 'b', ['c']);
  assert.throws(() => add(waiting, 'c', ['a']), /cycl/i);
  assert.doesNotThrow(() => run.verifyRunState(add(waiting, 'c')));
});

test('lease timestamps cannot move backwards', () => {
  const claimed = run.claimRepositoryIntegrationWriterLease(initial(), lease).state;
  const holder = { repository: lease.repository, holderRunId: lease.claimantRunId, ttlMs: 1000, now: '2026-11-25T11:59:00Z' };
  assert.throws(() => run.heartbeatRepositoryIntegrationWriterLease(claimed, holder), /before|predate/);
  assert.throws(() => run.releaseRepositoryIntegrationWriterLease(claimed, holder), /before|predate/);
});

test('phase replay compares instants even across offset boundaries', () => {
  const claimed = run.claimRepositoryIntegrationWriterLease(initial(), { ...lease, now: '2026-11-25T14:00:00+02:00' }).state;
  const next = run.transitionRun(claimed, 'estate-inventory', { inventory: { entries: ['repo'] } }, later);
  assert.doesNotThrow(() => run.verifyRunState(next));
});

test('direct saves reject stale, divergent or unrelated runs', t => {
  const path = file(t);
  const first = initial();
  const advanced = add(first, 'a');
  run.saveRunState(path, first);
  run.saveRunState(path, advanced);
  run.saveRunState(path, advanced);
  for (const stale of [first, add(first, 'b'), run.createRunState('other','fixture')]) {
    assert.throws(() => run.saveRunState(path, stale), /stale|diverg|identity/);
    assert.deepEqual(run.loadRunState(path), advanced);
  }
  assert.equal(fs.statSync(path).mode & 0o777, 0o600);
});

test('failed publication leaves a readable run without temporary files', t => {
  const path = file(t);
  run.saveRunState(path, initial());
  const original = fs.renameSync;
  fs.renameSync = () => { throw new Error('publication failed'); };
  syncBuiltinESMExports();
  try {
    assert.throws(() => run.saveRunState(path, add(initial(), 'a')), /publication failed/);
  } finally {
    fs.renameSync = original;
    syncBuiltinESMExports();
  }
  assert.deepEqual(run.loadRunState(path), initial());
  assert.deepEqual(fs.readdirSync(join(path, '..')).filter(name => name.endsWith('.tmp')), []);
});

test('writer reservation survives contention and releases on process death', { timeout: 10000 }, async t => {
  const path = file(t);
  run.saveRunState(path, initial());
  const child = spawn(process.execPath, ['--input-type=module', '-e', `
    import { DatabaseSync } from 'node:sqlite';
    const db = new DatabaseSync(process.argv[1]);
    db.exec('BEGIN IMMEDIATE');
    process.stdout.write('ready');
    setTimeout(() => process.exit(1), 8000);
  `, path + '.writer.sqlite'], { stdio: ['ignore','pipe','inherit'] });
  t.after(() => { if (child.exitCode === null && child.signalCode === null) child.kill(); });
  const closed = once(child, 'close');
  assert.equal(await Promise.race([once(child.stdout,'data').then(([data]) => String(data)), closed]), 'ready');
  assert.throws(() => run.saveRunState(path, add(initial(), 'a')), /locked|busy/);
  assert.throws(() => run.claimRepositoryIntegrationWriterLeaseAtPath(path, lease), /locked|busy/);
  child.kill('SIGKILL');
  assert.deepEqual(await closed, [null,'SIGKILL']);
  assert.ok(run.claimRepositoryIntegrationWriterLeaseAtPath(path, lease).granted);
  assert.equal(run.loadRunState(path).integrationWriterLeases.length, 1);
});

function rebuildSnapshot(state: run.RunState) {
  const latest = state.checkpoints.at(-1)!;
  const { checkpointId: _checkpointId, ...fields } = latest;
  latest.checkpointId = run.digest(fields);
  const { stateDigest: _stateDigest, ...payload } = state;
  state.stateDigest = run.digest(payload);
  return state;
}

test('recomputed snapshot hashes cannot mask contradictory delivery actions', () => {
  const { state } = run.recordExternalDeliveryEdgeInRun(initial(), { ...edge, publishedVersion: '1' });
  state.externalDeliveryEdges[0].status = 'blocked';
  state.checkpoints[0].externalDeliveryEdges[0].status = 'blocked';
  assert.throws(() => run.verifyRunState(rebuildSnapshot(state)), /inconsistent/);
});

test('a lease receipt must identify the lease generation and holder', () => {
  const { state } = run.claimRepositoryIntegrationWriterLease(initial(), lease);
  const receipt = state.integrationWriterLeaseReceipts[0];
  receipt.holderRunId = 'other';
  const { receiptId: _receiptId, ...payload } = receipt;
  receipt.receiptId = run.digest(payload);
  state.checkpoints[0].integrationWriterLeaseReceipts[0] = structuredClone(receipt);
  assert.throws(() => run.verifyRunState(rebuildSnapshot(state)), /lease receipt/);
});

test('a worker brief cannot name a different task after the digest is refreshed', () => {
  const { state } = run.dispatchReadyTaskInRun(add(initial(), 'a'), {
    taskId: 'a', taskDigest: run.digest('a'), workerId: 'first', centralOwner: 'owner',
    objective: 'Perform a', ownedPaths: ['a.ts'], acceptance: ['Test a'], now: time,
  });
  state.dispatchExecutions[0].brief.taskId = 'other';
  state.checkpoints.at(-1)!.dispatchExecutions[0].brief.taskId = 'other';
  assert.throws(() => run.verifyRunState(rebuildSnapshot(state)), /brief/);
});

test('checkpoint and current evidence references must agree', () => {
  const state = add(initial(), 'a');
  state.evidenceReferences.push('unrecorded');
  assert.throws(() => run.verifyRunState(rebuildSnapshot(state)), /checkpoint/);
});

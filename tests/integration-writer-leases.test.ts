import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  claimIntegrationWriterLease,
  claimRepositoryIntegrationWriterLease,
  claimRepositoryIntegrationWriterLeaseAtPath,
  createRunState,
  digest,
  type RunState,
  heartbeatRepositoryIntegrationWriterLease,
  heartbeatRepositoryIntegrationWriterLeaseAtPath,
  loadRunState,
  releaseRepositoryIntegrationWriterLease,
  releaseRepositoryIntegrationWriterLeaseAtPath,
  resumeRunFromCheckpoint,
  saveRunState,
  transitionRun,
  verifyRunState,
} from '../bin/orchestration-run-state.ts';

const repository = 'heymegabyte/agent-skills';

test('exactly one claimant holds a repository lease and collision is attributable', () => {
  const initial = createRunState('coordinator', 'writer-leases');
  const first = claimRepositoryIntegrationWriterLease(initial, { repository, claimantRunId: 'run-a', now: '2026-11-25T10:00:00.000Z', ttlMs: 60_000 });
  assert.equal(first.granted, true);
  assert.equal(first.disposition, 'granted');
  const second = claimRepositoryIntegrationWriterLease(first.state, { repository, claimantRunId: 'run-b', now: '2026-11-25T10:00:01.000Z', ttlMs: 60_000 });
  assert.equal(second.granted, false);
  assert.equal(second.disposition, 'collision-waiting');
  assert.equal(second.receipt.kind, 'collision');
  assert.equal(second.receipt.claimantRunId, 'run-b');
  assert.equal(second.receipt.holderRunId, 'run-a');
  assert.equal(second.state.integrationWriterLeases.filter((lease) => lease.status === 'active').length, 1);
  assert.throws(() => claimRepositoryIntegrationWriterLease(second.state, { repository, claimantRunId: 'run-c', now: '2026-11-25T10:00:02.000Z', ttlMs: 60_000 }, initial.stateDigest), /stale state transition/);
});

test('holder heartbeat renews the lease and non-holder cannot heartbeat or release it', () => {
  const claimed = claimRepositoryIntegrationWriterLease(createRunState('coordinator-heartbeat', 'writer-leases'), { repository, claimantRunId: 'run-a', now: '2026-11-25T10:00:00.000Z', ttlMs: 10_000 });
  const renewed = heartbeatRepositoryIntegrationWriterLease(claimed.state, { repository, holderRunId: 'run-a', now: '2026-11-25T10:00:05.000Z', ttlMs: 20_000 });
  const lease = renewed.integrationWriterLeases.find((candidate) => candidate.status === 'active')!;
  assert.equal(lease.heartbeatAt, '2026-11-25T10:00:05.000Z');
  assert.equal(lease.expiresAt, '2026-11-25T10:00:25.000Z');
  assert.throws(() => heartbeatRepositoryIntegrationWriterLease(renewed, { repository, holderRunId: 'run-b', now: '2026-11-25T10:00:06.000Z', ttlMs: 20_000 }), /not held by claimant/);
  assert.throws(() => releaseRepositoryIntegrationWriterLease(renewed, { repository, holderRunId: 'run-b', now: '2026-11-25T10:00:06.000Z' }), /not held by claimant/);
});

test('expired lease recovers with a new generation and survives persistence', (t) => {
  const first = claimRepositoryIntegrationWriterLease(createRunState('coordinator-recovery', 'writer-leases'), { repository, claimantRunId: 'run-a', now: '2026-11-25T10:00:00.000Z', ttlMs: 5_000 });
  const recovered = claimRepositoryIntegrationWriterLease(first.state, { repository, claimantRunId: 'run-b', now: '2026-11-25T10:00:06.000Z', ttlMs: 10_000 });
  assert.equal(recovered.disposition, 'recovered-expired');
  assert.equal(recovered.lease.generation, 2);
  assert.equal(recovered.state.integrationWriterLeases.find((lease) => lease.holderRunId === 'run-a')?.status, 'recovered');
  assert.equal(recovered.state.integrationWriterLeaseReceipts.at(-2)?.kind, 'recovery');
  assert.equal(recovered.state.integrationWriterLeaseReceipts.at(-1)?.kind, 'claim');
  const released = releaseRepositoryIntegrationWriterLease(recovered.state, { repository, holderRunId: 'run-b', now: '2026-11-25T10:00:07.000Z' });
  assert.equal(released.integrationWriterLeases.filter((lease) => lease.status === 'active').length, 0);
  assert.equal(released.integrationWriterLeaseReceipts.at(-1)?.kind, 'release');

  const root = mkdtempSync(join(tmpdir(), 'writer-lease-state-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, 'run.json');
  saveRunState(path, released);
  const loaded = loadRunState(path);
  assert.deepEqual(loaded, released);
  assert.doesNotThrow(() => verifyRunState(loaded));
});

test('controlled competing-writer contract uses the production lease primitive', () => {
  const result = claimIntegrationWriterLease({ repository, claimants: ['run-a', 'run-b'], now: '2026-11-25T10:00:00.000Z' });
  assert.deepEqual({ granted: result.granted, waiting: result.waiting, collisionReceipt: Boolean(result.collisionReceipt) }, { granted: 1, waiting: 1, collisionReceipt: true });
});

test('lease checkpoints remain valid across orchestration phase transitions', () => {
  const claimed = claimRepositoryIntegrationWriterLease(createRunState('coordinator-phases', 'writer-leases'), { repository, claimantRunId: 'run-a', now: '2026-11-25T10:00:00.000Z', ttlMs: 60_000 });
  let state = transitionRun(claimed.state, 'estate-inventory', { inventory: { entries: ['repo'] } }, '2026-11-25T10:00:01.000Z');
  state = heartbeatRepositoryIntegrationWriterLease(state, { repository, holderRunId: 'run-a', now: '2026-11-25T10:00:02.000Z', ttlMs: 60_000 });
  state = transitionRun(state, 'research', { research: ['receipt'] }, '2026-11-25T10:00:03.000Z');
  assert.doesNotThrow(() => verifyRunState(state));
});

test('path-backed claims serialize through an exclusive state lock and atomic rename', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'writer-lease-atomic-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, 'run.json');
  saveRunState(path, createRunState('coordinator-atomic', 'writer-leases'));
  const first = claimRepositoryIntegrationWriterLeaseAtPath(path, { repository, claimantRunId: 'run-a', now: '2026-11-25T10:00:00.000Z', ttlMs: 60_000 });
  const second = claimRepositoryIntegrationWriterLeaseAtPath(path, { repository, claimantRunId: 'run-b', now: '2026-11-25T10:00:01.000Z', ttlMs: 60_000 });
  assert.equal(first.granted, true);
  assert.equal(second.granted, false);
  const persisted = loadRunState(path);
  assert.equal(persisted.integrationWriterLeases.filter((lease) => lease.status === 'active').length, 1);
  assert.equal(persisted.integrationWriterLeaseReceipts.at(-1)?.kind, 'collision');
});

const at = (ms: number) => new Date(Date.UTC(2026, 0, 1) + ms).toISOString();
const claim = (state: RunState, claimantRunId = 'a', ms = 0, repo = repository) =>
  claimRepositoryIntegrationWriterLease(state, { repository: repo, claimantRunId, now: at(ms), ttlMs: 1000 });
const initial = () => createRunState('replay', 'lease-history');
const holder = { repository, holderRunId: 'a' };

test('existing holder reuses the latest persisted grant or renewal, even after a collision', () => {
  const first = claim(initial());
  const repeated = claim(first.state, 'a', 10);
  assert.equal(repeated.state, first.state);
  assert.deepEqual(repeated.receipt, first.receipt);
  const renewed = heartbeatRepositoryIntegrationWriterLease(first.state, { ...holder, now: at(100), ttlMs: 2000 });
  const waiting = claim(renewed, 'b', 110);
  const again = claim(waiting.state, 'a', 120);
  assert.deepEqual(again.receipt, renewed.integrationWriterLeaseReceipts.at(-1));
  assert.equal(again.lease.expiresAt, at(2100));
});

test('writer time is ordered per repository, including collisions and released generations', () => {
  const active = claim(initial()).state;
  const waiting = claim(active, 'b', 500).state;
  assert.throws(() => claim(waiting, 'a', 499), /predate/);
  assert.throws(() => claim(waiting, 'b', 499), /predate/);
  assert.throws(() => heartbeatRepositoryIntegrationWriterLease(waiting, { ...holder, now: at(499), ttlMs: 100 }), /predate/);
  assert.throws(() => releaseRepositoryIntegrationWriterLease(waiting, { ...holder, now: at(499) }), /predate/);
  const released = releaseRepositoryIntegrationWriterLease(waiting, { ...holder, now: at(501) });
  assert.throws(() => claim(released, 'b', 500), /predate/);
  const independent = claim(released, 'other', 1, 'second').state;
  const next = claim(independent, 'b', 501);
  assert.equal(next.lease.generation, 2);
  verifyRunState(next.state);
});

test('claim rejects padded identities and expiry outside the snapshot timestamp range', () => {
  assert.throws(() => claim(initial(), ' a'), /claimant/);
  assert.throws(() => claim(initial(), 'a', 0, repository + ' '), /repository/);
  assert.throws(() => claimRepositoryIntegrationWriterLease(initial(), {
    repository, claimantRunId: 'a', now: '9999-12-31T23:59:59.999Z', ttlMs: 1,
  }), /expiry/);
});

// Rebuild outer checksums to isolate semantic replay from byte-integrity checks.
function rebuild(state: RunState): RunState {
  let previous: string | null = null;
  for (const checkpoint of state.checkpoints) {
    checkpoint.priorCheckpointId = previous;
    for (const receipt of checkpoint.integrationWriterLeaseReceipts) {
      const { receiptId: _id, ...payload } = receipt;
      receipt.receiptId = digest(payload);
    }
    const { checkpointId: _id, ...payload } = checkpoint;
    previous = checkpoint.checkpointId = digest(payload);
  }
  const last = state.checkpoints.at(-1)!;
  state.integrationWriterLeases = structuredClone(last.integrationWriterLeases);
  state.integrationWriterLeaseReceipts = structuredClone(last.integrationWriterLeaseReceipts);
  const { stateDigest: _digest, ...payload } = state;
  return { ...state, stateDigest: digest(payload) };
}

test('fresh checksums cannot hide contradictory writer history', () => {
  const active = claim(initial()).state;
  const recovered = claim(active, 'b', 1000).state;
  verifyRunState(recovered);
  const reject = (edit: (steps: RunState['checkpoints']) => void) => {
    const copy = structuredClone(recovered);
    edit(copy.checkpoints);
    assert.throws(() => verifyRunState(rebuild(copy)), /lease/);
  };
  reject(([first]) => first.integrationWriterLeaseReceipts.pop());
  reject(([, last]) => last.integrationWriterLeaseReceipts.pop());
  reject(([, last]) => last.integrationWriterLeaseReceipts.reverse());
  reject(([, last]) => { last.integrationWriterLeaseReceipts[1].claimantRunId = 'other'; });
  reject(([first]) => { first.integrationWriterLeases[0].expiresAt = at(1001); });
  reject(([, last]) => { last.integrationWriterLeases[1].status = 'released'; });
  reject(([, last]) => { last.action = 'writer-claim:unrelated:b'; });
  reject(([first]) => { first.recordedAt = at(2); });
  reject(([, last]) => { last.integrationWriterLeaseReceipts[0].claimantRunId = 'other'; });
});

test('failed path mutation leaves the prior lease intact', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'writer-history-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, 'run.json');
  const saved = claim(initial(), 'a', 200).state;
  saveRunState(path, saved);
  assert.throws(() => claimRepositoryIntegrationWriterLeaseAtPath(path, {
    repository, claimantRunId: 'b', now: at(199), ttlMs: 500,
  }), /predate/);
  assert.deepEqual(loadRunState(path), saved);
});

test('lease ID fences delayed releases and heartbeats after the same holder reacquires', () => {
  const first = claim(initial());
  const second = claim(first.state, 'a', 1000);
  assert.notEqual(first.lease.leaseId, second.lease.leaseId);
  const input = { ...holder, now: at(1010), ttlMs: 1000 };
  for (const leaseId of [undefined, first.lease.leaseId]) {
    assert.throws(() => releaseRepositoryIntegrationWriterLease(second.state, { ...input, leaseId }), /lease ID/);
    assert.throws(() => heartbeatRepositoryIntegrationWriterLease(second.state, { ...input, leaseId }), /lease ID/);
  }
  const current = { ...input, leaseId: second.lease.leaseId };
  const renewed = heartbeatRepositoryIntegrationWriterLease(second.state, current);
  const released = releaseRepositoryIntegrationWriterLease(renewed, current);
  assert.equal(released.integrationWriterLeases.at(-1)?.status, 'released');
  verifyRunState(released);
});

test('resume cannot restore ownership before a recorded lease event', () => {
  const state = claim(initial(), 'a', 100).state;
  const resume = (now: string) => resumeRunFromCheckpoint(state, {
    expectedStateDigest: state.stateDigest, expectedCheckpointId: state.checkpoints.at(-1)!.checkpointId,
    now, stallAfterMs: 100, centralOwner: 'a',
  });
  assert.throws(() => resume(at(99)), /predate/);
  assert.equal(resume(at(100)).restoredLeases.length, 1);
  assert.equal(resume(at(1100)).recoverableLeases.length, 1);
});

test('saved lease generation survives stale requests and a subsequent valid renewal and release', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'writer-generation-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, 'run.json');
  const first = claim(initial());
  const second = claim(first.state, 'a', 1000);
  saveRunState(path, second.state);
  const stale = { ...holder, now: at(1010), ttlMs: 100, leaseId: first.lease.leaseId };
  assert.throws(() => heartbeatRepositoryIntegrationWriterLeaseAtPath(path, stale), /lease ID/);
  assert.throws(() => releaseRepositoryIntegrationWriterLeaseAtPath(path, stale), /lease ID/);
  assert.deepEqual(loadRunState(path), second.state);
  const current = { ...stale, leaseId: second.lease.leaseId };
  heartbeatRepositoryIntegrationWriterLeaseAtPath(path, current);
  releaseRepositoryIntegrationWriterLeaseAtPath(path, { ...current, now: at(1050) });
  assert.deepEqual(loadRunState(path).integrationWriterLeaseReceipts.map(item => item.kind),
    ['claim', 'recovery', 'claim', 'heartbeat', 'release']);
});

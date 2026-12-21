import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test, { type TestContext } from 'node:test';
import {
  admit,
  DurableWorkLedger,
  expansionAllowed,
  score,
  type WorkCandidate,
} from '../bin/autonomous-work-admission.ts';

const now = '2026-01-01T00:00:00Z';
const end = '2026-01-01T00:00:01.000Z';
const early = '2026-01-01T03:00:00.500+03:00';
const candidate: WorkCandidate = {
  id: 'work',
  companyId: 'company',
  projectId: 'project',
  agentId: 'worker',
  provider: 'provider',
  repository: 'repo',
  class: 'optional',
  priority: 1,
  expectedValue: 1,
  urgency: 1,
  risk: 0,
  estimatedCost: 1,
  dependencyReadiness: 1,
  capacityFit: 1,
  verification: 1,
  novelty: 1,
  reversibility: 1,
  evidence: 1,
  createdAt: now,
};
const limits = { company: 1, project: 1, agent: 1, provider: 1, repository: 1 };
const stable = { incident: false, errorBudgetBurn: 0, burnThreshold: 1 };
function decision(item: WorkCandidate) {
  return admit(item, [], limits, stable, now);
}
function ledger(t: TestContext, seed = true) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const queue = new DurableWorkLedger(db);
  if (seed) assert.equal(queue.enqueue(candidate, decision(candidate)), true);
  return queue;
}
test('protected work requires nonblank authority and actual review references', () => {
  const item: WorkCandidate = {
    ...candidate,
    protectedEffect: 'payments',
    authorityEvidence: 'grant',
    riskReviewEvidence: ['review'],
  };
  assert.equal(decision(item).admitted, true);
  for (const riskReviewEvidence of [[' '], ['ok', ''], 'fake', [7], new Array(1)]) {
    assert.equal(decision({ ...item, riskReviewEvidence } as WorkCandidate).admitted, false);
  }
  assert.equal(decision({ ...item, authorityEvidence: ' ' }).admitted, false);
  assert.equal(
    decision({ ...item, protectedEffect: '' } as unknown as WorkCandidate).admitted,
    false,
  );
});
test('invalid clocks, scopes, evidence and reliability cannot bypass admission', () => {
  assert.equal(admit(candidate, [], { ...limits, provider: NaN }, stable, now).admitted, false);
  assert.equal(admit(candidate, [], limits, stable, '2026-02-30T00:00:00Z').admitted, false);
  assert.equal(decision({ ...candidate, provider: ' ' }).admitted, false);
  assert.equal(expansionAllowed({ ...candidate, evidence: Infinity }, stable), false);
  assert.equal(
    expansionAllowed(candidate, { ...stable, incident: undefined } as unknown as typeof stable),
    false,
  );
  assert.equal(admit(candidate, [candidate], limits, stable, now).reason, 'company-wip-limit');
  const pressure = { ...stable, errorBudgetBurn: 1 };
  assert.equal(admit(candidate, [], limits, pressure, now).admitted, false);
  const repair = { ...candidate, class: 'repair' as const };
  assert.equal(admit(repair, [], limits, pressure, now).admitted, true);
  assert.ok(score(repair, now) > score(candidate, now));
});
test('enqueue requires the original positive decision for the same candidate', (t) => {
  const q = ledger(t, false);
  const denied = admit(candidate, [candidate], limits, stable, now);
  assert.equal(q.enqueue(candidate, denied), false);
  assert.equal(q.enqueue(candidate, { ...denied, admitted: true }), false);
  const approved = decision(candidate);
  assert.equal(q.enqueue({ ...candidate, id: 'other' }, approved), false);
  assert.deepEqual(q.inspect(), []);
  assert.deepEqual(q.leaseOutbox('owner', now, 1000), []);
  assert.equal(q.enqueue(candidate, approved), true);
  assert.equal(q.enqueue(candidate, approved), false);
});
test('outbox failure rolls back the work insert', (t) => {
  const q = ledger(t, false);
  q.db.exec(
    "CREATE TRIGGER fail BEFORE INSERT ON work_outbox BEGIN SELECT RAISE(ABORT,'blocked'); END",
  );
  assert.throws(() => q.enqueue(candidate, decision(candidate)), /blocked/);
  assert.deepEqual(q.inspect(), []);
});
test('reject invalid leases and unlimited SQLite batch requests', (t) => {
  const q = ledger(t);
  assert.throws(() => q.lease(' ', now, 1));
  assert.throws(() => q.lease('owner', now, 0));
  assert.throws(() => q.leaseOutbox('owner', now, -1));
  assert.throws(() => q.leaseOutbox('owner', now, 100, -1));
  assert.equal(q.inspect()[0].attempts, 0);
});
test('offset clocks do not steal active work or outbox leases', (t) => {
  const q = ledger(t);
  assert.deepEqual(q.lease('one', now, 1000), candidate);
  assert.equal(q.leaseOutbox('one', now, 1000).length, 1);
  q.replay('work', early);
  q.replayOutbox('queued:work', early);
  assert.equal(q.lease('two', early, 1000), undefined);
  assert.deepEqual(q.leaseOutbox('two', early, 1000), []);
});
test('exclusive expiry, owner checks and terminal acknowledgements', (t) => {
  const q = ledger(t);
  q.lease('one', now, 1000);
  q.leaseOutbox('one', now, 1000);
  q.acknowledge('work', 'one', end);
  q.acknowledgeOutbox('queued:work', 'one', end);
  assert.equal(q.lease('two', end, 1000)?.id, 'work');
  assert.equal(q.leaseOutbox('two', end, 1000).length, 1);
  q.acknowledge('work', 'one', end);
  q.acknowledgeOutbox('queued:work', 'one', end);
  assert.equal(q.inspect()[0].state, 'leased');
  assert.equal(q.db.prepare('SELECT state FROM work_outbox').get()?.state, 'leased');
  q.acknowledge('work', 'two', end);
  q.acknowledgeOutbox('queued:work', 'two', end);
  q.replay('work');
  q.replayOutbox('queued:work');
  assert.equal(q.inspect()[0].state, 'acknowledged');
  assert.deepEqual(q.leaseOutbox('three', end, 1000), []);
});
test('cancellation withdraws outstanding notifications', (t) => {
  const q = ledger(t);
  q.cancel('work');
  q.replayOutbox('queued:work');
  assert.deepEqual(q.leaseOutbox('owner', now, 1000), []);
  assert.equal(q.lease('owner', now, 1000), undefined);
});
test('pre-upgrade denied records cannot become leases', (t) => {
  const q = ledger(t);
  q.db
    .prepare('UPDATE work_items SET explanation=?')
    .run(JSON.stringify(admit(candidate, [candidate], limits, stable, now)));
  assert.equal(q.lease('one', now, 1000), undefined);
  assert.deepEqual(q.leaseOutbox('one', now, 1000), []);
});

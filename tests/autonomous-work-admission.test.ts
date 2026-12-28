import test from 'node:test'; import assert from 'node:assert/strict'; import { DatabaseSync } from 'node:sqlite';
import { DurableWorkLedger, admit, score, type AdmissionLimits, type ReliabilityState, type WorkCandidate } from '../bin/autonomous-work-admission.ts';
const candidate = (id: string, overrides: Partial<WorkCandidate> = {}): WorkCandidate => ({ id, companyId: 'c', projectId: 'p', agentId: 'a', provider: 'codex', repository: 'repo', class: 'optional', priority: .5, expectedValue: .9, urgency: .5, risk: .1, estimatedCost: .1, dependencyReadiness: 1, capacityFit: 1, verification: .9, novelty: .9, reversibility: .9, evidence: .9, createdAt: '2026-11-23T00:00:00Z', ...overrides });
const limits: AdmissionLimits = { company: 2, project: 2, agent: 2, provider: 2, repository: 2 }; const healthy: ReliabilityState = { incident: false, errorBudgetBurn: .1, burnThreshold: 1 };
test('committed outcome deterministically outranks optional frontier work', () => assert.ok(score(candidate('committed', { class: 'committed' }), '2026-11-23T12:00:00Z') > score(candidate('optional'), '2026-11-23T12:00:00Z')));
test('bounded queue age increases priority to prevent starvation', () => assert.ok(score(candidate('old', { createdAt: '2026-10-01T00:00:00Z' }), '2026-11-23T12:00:00Z') > score(candidate('new', { createdAt: '2026-11-23T00:00:00Z' }), '2026-11-23T12:00:00Z')));
test('all WIP scopes deny before provider work begins', () => {
  for (const scope of Object.keys(limits) as Array<keyof AdmissionLimits>) { const scoped = { ...limits, [scope]: 0 }; assert.equal(admit(candidate(scope), [], scoped, healthy, '2026-11-23T12:00:00Z').reason, `${scope}-wip-limit`); }
});
test('incidents and SLO burn suppress expansion and prioritize repair', () => {
  const burned = { incident: false, errorBudgetBurn: 2, burnThreshold: 1 };
  assert.equal(admit(candidate('optional'), [], limits, burned, '2026-11-23T12:00:00Z').reason, 'reliability-pressure-pauses-expansion');
  assert.equal(admit(candidate('repair', { class: 'repair' }), [], limits, burned, '2026-11-23T12:00:00Z').reason, 'repair-prioritized-by-error-budget');
  assert.equal(admit(candidate('weak', { novelty: .1 }), [], limits, healthy, '2026-11-23T12:00:00Z').admitted, false);
});
test('protected work is not admitted without authority and risk-review evidence', () => {
  const blocked = admit(candidate('protected', { class: 'committed', protectedEffect: 'destructive-operation' }), [], limits, healthy, '2026-11-23T12:00:00Z');
  assert.equal(blocked.admitted, false);
  assert.match(blocked.reason, /authority-and-risk-review-required/);
  const admitted = admit(candidate('authorized', { class: 'committed', protectedEffect: 'external-authority', authorityEvidence: 'owner-receipt', riskReviewEvidence: ['review-receipt'] }), [], limits, healthy, '2026-11-23T12:00:00Z');
  assert.equal(admitted.admitted, true);
});
test('transactional ledger deduplicates, leases, replays, cancels, explains, and acknowledges terminally', () => {
  const ledger = new DurableWorkLedger(new DatabaseSync(':memory:')); const work = candidate('w1'); const explanation = admit(work, [], limits, healthy, '2026-11-23T12:00:00Z');
  assert.equal(ledger.enqueue(work, explanation), true); assert.equal(ledger.enqueue(work, explanation), false);
  const event = ledger.leaseOutbox('dispatcher', '2026-11-23T12:00:00Z', 1000)[0]!; assert.equal(event.workId, 'w1');
  assert.equal(ledger.leaseOutbox('other', '2026-11-23T12:00:00Z', 1000).length, 0); ledger.replayOutbox(event.eventId);
  assert.equal(ledger.leaseOutbox('dispatcher', '2026-11-23T12:00:00Z', 1000).length, 1); ledger.acknowledgeOutbox(event.eventId, 'dispatcher'); assert.equal(ledger.leaseOutbox('dispatcher', '2026-11-24T12:00:00Z', 1000).length, 0);
  assert.equal(ledger.lease('worker', '2026-11-23T12:00:00Z', 1000)?.id, 'w1'); ledger.replay('w1'); assert.equal(ledger.lease('worker', '2026-11-23T12:00:00Z', 1000)?.id, 'w1'); ledger.cancel('w1'); assert.equal(ledger.inspect()[0]!.state, 'cancelled'); assert.equal(ledger.inspect()[0]!.explanation.reason, explanation.reason);
});
test('mutation/outbox crash rolls back atomically and expired dispatch lease preserves one logical event', () => {
  const db = new DatabaseSync(':memory:'); const ledger = new DurableWorkLedger(db); const work = candidate('crash'); const explanation = admit(work, [], limits, healthy, '2026-11-23T12:00:00Z');
  db.exec(`CREATE TRIGGER fail_outbox BEFORE INSERT ON work_outbox BEGIN SELECT RAISE(ABORT, 'simulated crash'); END`);
  assert.throws(() => ledger.enqueue(work, explanation), /simulated crash/); assert.equal(ledger.inspect().length, 0);
  db.exec('DROP TRIGGER fail_outbox'); assert.equal(ledger.enqueue(work, explanation), true);
  const first = ledger.leaseOutbox('d1', '2026-11-23T12:00:00Z', 1000)[0]!;
  assert.equal(ledger.leaseOutbox('d2', '2026-11-23T12:00:00.500Z', 1000).length, 0);
  const recovered = ledger.leaseOutbox('d2', '2026-11-23T12:00:02Z', 1000)[0]!;
  assert.equal(recovered.eventId, first.eventId);
});

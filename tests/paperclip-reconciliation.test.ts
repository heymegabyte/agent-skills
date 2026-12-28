import assert from 'node:assert/strict';
import test from 'node:test';

import { buildReconciliationPlan, stableOriginKey, validateTerminalRecord } from '../bin/paperclip-reconciliation.ts';

const origin = { repository: 'agent-skills', changeId: 'control-plane', environment: 'production' };
const desired = { origin, title: '[openspec:agent-skills:control-plane] Control plane', requestedStatus: 'done' as const, evidenceIds: ['commit:abc', 'test:green'] };

test('reconciliation identity and dry-run plan are deterministic', () => {
  const first = buildReconciliationPlan([], desired);
  const second = buildReconciliationPlan([], { ...desired, evidenceIds: ['test:green', 'commit:abc'] });
  assert.equal(first.originKey, stableOriginKey(origin));
  assert.equal(first.idempotencyKey, second.idempotencyKey);
  assert.equal(first.correlationId, second.correlationId);
  assert.equal(first.action, 'create');
});

test('Paperclip lifecycle wins conflicts and duplicates are deterministic', () => {
  const plan = buildReconciliationPlan([
    { id: 'later', title: desired.title, status: 'blocked', createdAt: '2026-11-23T12:00:00Z' },
    { id: 'first', title: desired.title, status: 'in_progress', createdAt: '2026-11-23T11:00:00Z' },
  ], desired);
  assert.equal(plan.canonicalIssueId, 'first');
  assert.deepEqual(plan.duplicateIssueIds, ['later']);
  assert.equal(plan.authoritativeStatus, 'in_progress');
  assert.deepEqual(plan.conflicts, [{ field: 'status', authoritative: 'in_progress', requested: 'done' }]);
});

test('terminal outcomes require evidence and accounting closure', () => {
  assert.doesNotThrow(() => validateTerminalRecord({ runId: 'run', issueId: 'issue', status: 'succeeded', accountingStatus: 'settled', evidenceIds: ['receipt'], finishedAt: '2026-11-23T12:00:00Z' }));
  assert.throws(() => validateTerminalRecord({ runId: 'run', issueId: 'issue', status: 'succeeded', accountingStatus: 'pending', evidenceIds: ['receipt'], finishedAt: '2026-11-23T12:00:00Z' }), /accounting closure/);
  assert.throws(() => validateTerminalRecord({ runId: 'run', issueId: 'issue', status: 'cancelled', accountingStatus: 'pending', evidenceIds: ['receipt'], finishedAt: '2026-11-23T12:00:00Z' }), /pending accounting/);
});

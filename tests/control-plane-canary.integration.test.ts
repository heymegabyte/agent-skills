import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { buildReconciliationPlan, validateTerminalRecord } from '../bin/paperclip-reconciliation.ts';
import { ReservationLedger } from '../bin/control-plane-economics.ts';
import { dispatchWake, DurableEventInbox } from '../bin/control-plane-events.ts';
import { appendTraceHop, validateTrace } from '../bin/control-plane-observability.ts';
import { buildScorecards } from '../bin/control-plane-evaluation.ts';
import type { EvaluationRecord, ExecutionEnvelope } from '../bin/control-plane-contracts.ts';

test('OpenSpec to terminal evaluation canary closes identity and accounting', async () => {
  const plan = buildReconciliationPlan([], { origin: { repository: 'fixture', changeId: 'canary', environment: 'test' }, title: 'canary', requestedStatus: 'todo', evidenceIds: ['openspec:canary'] });
  const ledger = new ReservationLedger(); ledger.reserve(plan.idempotencyKey, '25');
  const inbox = new DurableEventInbox(new DatabaseSync(':memory:'));
  inbox.ingest({ idempotencyKey: plan.idempotencyKey, correlationId: plan.correlationId, kind: 'assignment', targetAgent: 'architect', occurredAt: '2026-11-23T00:00:00Z' });
  const leased = inbox.lease('openclaw', '2026-11-23T00:00:01Z', 10_000);
  const wake = await dispatchWake(leased, { authority: () => true, budget: () => true, circuit: () => true }, async () => {});
  assert.equal(wake.allowed, true);
  ledger.settle(plan.idempotencyKey, '21'); inbox.acknowledge([plan.idempotencyKey], 'openclaw');
  validateTerminalRecord({ runId: wake.wakeId!, issueId: plan.originKey, status: 'succeeded', accountingStatus: 'settled', evidenceIds: ['test:pass'], finishedAt: '2026-11-23T00:01:00Z' });
  const envelope: ExecutionEnvelope = { schemaVersion: '1.0.0', identity: { companyId: 'fixture', projectId: 'fixture', issueId: plan.originKey, runId: wake.wakeId!, correlationId: plan.correlationId, agentId: 'architect', provider: 'fixture', model: 'fixture', environment: 'test' }, authority: { decision: 'allow', reasonCode: 'fixture', policyIds: ['fixture'] }, budget: { reservationId: plan.idempotencyKey, idempotencyKey: plan.idempotencyKey, amountCentsExact: '21', status: 'settled', companyId: 'fixture' }, trace: { traceId: 'a'.repeat(32), spanId: 'b'.repeat(16), sampled: true, classification: 'internal' }, outcome: 'succeeded', startedAt: '2026-11-23T00:00:00Z', finishedAt: '2026-11-23T00:01:00Z' };
  const trace = appendTraceHop({ envelope, hops: [] }, { component: 'openclaw', status: 'succeeded', at: envelope.finishedAt! });
  assert.deepEqual(validateTrace(trace), []);
  const evaluation: EvaluationRecord = { evaluationId: 'eval:canary', runId: wake.wakeId!, taskClass: 'canary', agentVersion: '1', skillVersion: '1', promptPolicyVersion: '1', model: 'fixture', provider: 'fixture', environment: 'test', evaluatorVersion: '1', accepted: true, escapedDefects: 0, rollbacks: 0, humanReworkMinutes: 0, cycleTimeMs: 60_000, costCentsExact: ledger.exposureCents(), safetyFindings: 0, recoverySucceeded: true };
  assert.equal(buildScorecards([evaluation])[0]!.costCentsExact, '21'); assert.equal(inbox.pendingCount(), 0);
});

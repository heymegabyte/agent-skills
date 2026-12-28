import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { coalesceCompatible, dispatchWake, DurableEventInbox, supervisoryHeartbeat, type ControlEvent } from '../bin/control-plane-events.ts';

const event = (key: string, kind: ControlEvent['kind'] = 'comment'): ControlEvent => ({ idempotencyKey: key, correlationId: 'run:1', kind, targetAgent: 'architect', occurredAt: '2026-11-22T10:00:00Z' });

test('durable inbox deduplicates, leases, acknowledges, and does not replay terminal events', () => {
  const inbox = new DurableEventInbox(new DatabaseSync(':memory:'));
  assert.equal(inbox.ingest(event('e1')).inserted, true);
  assert.equal(inbox.ingest(event('e1')).inserted, false);
  assert.deepEqual(inbox.lease('worker', '2026-11-22T10:01:00Z', 1_000).map((e) => e.idempotencyKey), ['e1']);
  inbox.acknowledge(['e1'], 'worker');
  inbox.replay('e1');
  assert.equal(inbox.pendingCount(), 0);
});

test('compatible comments coalesce and wake is identity-idempotent', async () => {
  const group = coalesceCompatible([event('e2'), event('e1')])[0]!;
  let delivered = '';
  const gates = { authority: () => true, budget: () => true, circuit: () => true };
  const first = await dispatchWake(group, gates, async (_agent, id) => { delivered = id; });
  const second = await dispatchWake([...group].reverse(), gates, async () => {});
  assert.equal(first.wakeId, second.wakeId);
  assert.equal(first.wakeId, delivered);
});

test('denied gate suppresses delivery and idle heartbeat is free', async () => {
  let called = false;
  const decision = await dispatchWake([event('e1', 'assignment')], { authority: () => true, budget: () => false, circuit: () => true }, async () => { called = true; });
  assert.equal(decision.reason, 'budget gate denied');
  assert.equal(called, false);
  assert.deepEqual(supervisoryHeartbeat({ pendingEvents: 0, driftFindings: 0, now: '2026-11-22T10:00:00Z', cadenceMs: 900_000 }), { launch: false, reason: 'idle no-op suppressed', checkedAt: '2026-11-22T10:00:00Z', cadenceMs: 900_000, estimatedCostCents: '0' });
});

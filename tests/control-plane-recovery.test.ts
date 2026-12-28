import assert from 'node:assert/strict';
import test from 'node:test';
import { deadLetter, propagateCancellation, RECOVERY_EXERCISES, selectPaceRoute } from '../bin/control-plane-recovery.ts';
import type { ExecutionEnvelope } from '../bin/control-plane-contracts.ts';

test('PACE selects only authorized healthy alternates within controls', () => {
  const state = { attempts: 1, maxAttempts: 3, deadlineAt: '2026-11-22T11:00:00Z', circuitOpen: false };
  const result = selectPaceRoute([{ id: 'primary', authorized: true, healthy: false }, { id: 'forbidden', authorized: false, healthy: true }, { id: 'alternate', authorized: true, healthy: true }], state, '2026-11-22T10:00:00Z');
  assert.equal(result.route?.id, 'alternate');
  assert.equal(selectPaceRoute([{ id: 'x', authorized: true, healthy: true }], { ...state, attempts: 3 }, '2026-11-22T10:00:00Z').route, undefined);
});

test('cancellation checkpoints children and closes reservations', () => {
  const parent = { executionId: 'p' } as ExecutionEnvelope;
  const children = propagateCancellation(parent, [{ id: 'c', state: 'running', reservationState: 'reserved' }], 'checkpoint:1');
  assert.deepEqual(children[0], { id: 'c', state: 'cancelled', reservationState: 'released', checkpointRef: 'checkpoint:1' });
});

test('dead letters and corrective work deduplicate by safe identity', () => {
  assert.deepEqual(deadLetter('exec:1', 'retry exhausted'), deadLetter('exec:1', 'retry exhausted'));
  assert.notEqual(deadLetter('exec:1', 'retry exhausted').identity, deadLetter('exec:2', 'retry exhausted').identity);
});

test('every recovery exercise has a measurable objective', () => {
  assert.equal(RECOVERY_EXERCISES.length, 5);
  assert.ok(RECOVERY_EXERCISES.every((exercise) => /within|without|configured|BLOCKED/.test(exercise.objective)));
});

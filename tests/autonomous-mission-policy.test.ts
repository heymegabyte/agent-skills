import assert from 'node:assert/strict';
import test from 'node:test';
import { decideAutonomy, type AutonomyInput } from '../bin/autonomous-mission-policy.ts';
const safe: AutonomyInput = { committedOutcomeComplete: false, reversible: true, inScope: true, adjacent: false, evidenceStrength: 1, measurableValue: 1, verifiable: true, budgetHealthy: true, deadlineHealthy: true, displacesCommittedWork: false };
test('safe ordinary choice executes autonomously', () => assert.equal(decideAutonomy(safe).decision, 'execute'));
test('moderate verified adjacent improvement expands', () => assert.equal(decideAutonomy({ ...safe, committedOutcomeComplete: true, adjacent: true }).decision, 'expand'));
test('speculative expansion is rejected', () => assert.equal(decideAutonomy({ ...safe, committedOutcomeComplete: true, adjacent: true, evidenceStrength: 0.4 }).decision, 'reject-expansion'));
test('budget and deadline pressure stop expansion', () => assert.equal(decideAutonomy({ ...safe, committedOutcomeComplete: true, budgetHealthy: false }).decision, 'stop-budget'));
test('credential and destructive gates route only to CEO', () => {
  assert.deepEqual(decideAutonomy({ ...safe, protectedEffect: 'credential' }), { decision: 'escalate-ceo', reason: 'credential', route: 'ceo' });
  assert.equal(decideAutonomy({ ...safe, protectedEffect: 'destructive-data' }).route, 'ceo');
});

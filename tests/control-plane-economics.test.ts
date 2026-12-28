import assert from 'node:assert/strict';
import test from 'node:test';
import { accountingHealth, evaluateBudget, planFleetBudgetSync, ReservationLedger } from '../bin/control-plane-economics.ts';

test('most restrictive policy governs warning and hard stop', () => {
  const policies = [
    { scope: 'company' as const, scopeId: 'c', limitCents: '1000' as const },
    { scope: 'project' as const, scopeId: 'p', limitCents: '500' as const, warnAtBps: 8000 },
    { scope: 'agent' as const, scopeId: 'a', limitCents: '700' as const },
  ];
  assert.equal(evaluateBudget(policies, '350', '50').health, 'WARN');
  assert.equal(evaluateBudget(policies, '490', '11').allowed, false);
  assert.equal(evaluateBudget(policies, '490', '11').governingScope, 'project:p');
});

test('reservation transitions are exact and idempotent', () => {
  const ledger = new ReservationLedger();
  assert.equal(ledger.reserve('run:1', '101'), ledger.reserve('run:1', '101'));
  assert.throws(() => ledger.reserve('run:1', '102'), /conflict/);
  ledger.settle('run:1', '99');
  assert.equal(ledger.exposureCents(), '99');
  assert.equal(ledger.release('run:1').state, 'settled');
  ledger.reserve('run:2', '17');
  ledger.release('run:2');
  assert.equal(ledger.exposureCents(), '99');
});

test('stale or unpriced accounting blocks conservatively', () => {
  assert.equal(accountingHealth({ pendingCents: '25', unpricedUnits: 1, oldestPendingAgeMs: 2, maxPendingAgeMs: 10 }).status, 'BLOCKED');
  assert.equal(accountingHealth({ pendingCents: '25', unpricedUnits: 0, oldestPendingAgeMs: 11, maxPendingAgeMs: 10 }).status, 'BLOCKED');
});

test('budget sync exposes changes and preserves explicit live policy', () => {
  const plan = planFleetBudgetSync([{ name: 'architect', budgetMonthlyCents: 1000 }, { name: 'ceo', budgetMonthlyCents: 2000 }], { architect: { limitCents: '700', explicit: true } });
  assert.deepEqual(plan.changes.map((c) => c.action), ['preserve', 'propose']);
  assert.match(plan.digest, /^sha256:/);
});

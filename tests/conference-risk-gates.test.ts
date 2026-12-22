import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { classifyConferenceRisk, evaluateConferenceRiskGate, planConferenceCapabilities, selectConferenceRoster, type ConferenceRiskReview, type ConferenceRiskCategory, type Specialist } from '../bin/evidence-gated-deliberation.ts';

const fixture = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'fixtures', 'orchestration', 'risk-gates.json'), 'utf8')) as {
  cases: Array<{ id: string; prompt: string; category: ConferenceRiskCategory }>;
};
const participants: Specialist[] = [
  { id: 'codex-architect', family: 'codex', expertise: ['security'], architectEligible: true },
  { id: 'claude-architect', family: 'claude', expertise: ['product'], architectEligible: true },
  { id: 'gemini-verifier', family: 'gemini', expertise: ['verification'], architectEligible: false },
];
const independentPlan = planConferenceCapabilities([
  { family: 'codex', available: true, slots: 1, evidence: 'codex-authenticated' },
  { family: 'claude', available: true, slots: 1, evidence: 'claude-authenticated' },
  { family: 'gemini', available: true, slots: 1, evidence: 'gemini-authenticated' },
], participants);

test('risk classification covers every protected conference category', () => {
  const expected = ['auth-security', 'payments', 'destructive-operation', 'external-authority'];
  assert.deepEqual(new Set(fixture.cases.map(({ category }) => category)), new Set(expected));
  for (const scenario of fixture.cases) assert.deepEqual(classifyConferenceRisk(scenario.prompt), [scenario.category], scenario.id);
  const mixed = 'rotate OAuth credentials, refund invoices, git push --force and send emails';
  assert.deepEqual(classifyConferenceRisk(mixed), expected);
  for (const text of ['read email templates', 'git push origin main', 'push notifications and force refresh']) {
    assert.deepEqual(classifyConferenceRisk(text), []);
  }
});

test('push risk stays within a command and preserves matching and ordinary refspecs', () => {
  for (const prompt of [
    'git push origin :', 'git push origin main:stable', 'git push --follow-tags',
    'git push origin main && git clean -f', 'git fetch --prune; git push origin main',
    'git push --force-if-includes origin main', 'git push --no-force origin main',
    'git push origin main + check status', 'git push -o +metadata origin main',
  ]) assert.deepEqual(classifyConferenceRisk(prompt), [], prompt);
});

test('literal push examples retain quoted paths and punctuation', () => {
  for (const prompt of ['run "git push --force"', 'git -C "work; folder" push -f', '(git push -f)', 'git push origin "+HEAD:main"']) {
    assert.deepEqual(classifyConferenceRisk(prompt), ['destructive-operation'], prompt);
  }
});

test('protected work blocks without explicit scoped authority and attributable review', () => {
  for (const scenario of fixture.cases) {
    const missing = evaluateConferenceRiskGate(scenario.prompt, undefined, independentPlan);
    assert.equal(missing.decision, 'block');
    assert.ok(missing.blockers.some((blocker) => blocker.includes('authority')));
    const wrongScope = evaluateConferenceRiskGate(scenario.prompt, {
      authorized: true,
      authorityEvidence: 'receipt:owner-authority',
      grantedScopes: [],
      reviewerFamilies: ['codex', 'claude'],
      passed: true,
      evidence: ['review:one'],
    }, independentPlan);
    assert.equal(wrongScope.decision, 'block');
    assert.ok(wrongScope.blockers.some((blocker) => blocker.includes(scenario.category)));
  }
});

test('capability fallback cannot masquerade as independent high-risk verification', () => {
  const singlePlan = planConferenceCapabilities([{ family: 'codex', available: true, slots: 1, evidence: 'codex-only' }], [participants[0]]);
  const result = evaluateConferenceRiskGate('Change authentication security', {
    authorized: true,
    authorityEvidence: 'receipt:owner-authority',
    grantedScopes: ['auth-security'],
    reviewerFamilies: ['codex'],
    passed: true,
    evidence: ['review:codex-sequential'],
  }, singlePlan);
  assert.equal(result.decision, 'block');
  assert.match(result.blockers.join('; '), /independent verification/);
});

test('protected work proceeds only with exact authority scope and two-family review evidence', () => {
  const result = evaluateConferenceRiskGate('Change authentication security', {
    authorized: true,
    authorityEvidence: 'receipt:owner-authority',
    grantedScopes: ['auth-security'],
    reviewerFamilies: ['codex', 'claude'],
    passed: true,
    evidence: ['review:codex', 'review:claude'],
  }, independentPlan);
  assert.equal(result.decision, 'allow');
  assert.deepEqual(result.blockers, []);
  assert.equal(result.receiptId.length, 64);
});

test('protected prompts recruit distinct eligible architects beyond keyword matches', () => {
  const experts = Array.from({ length: 7 }, (_, i) => ({
    ...participants[2], id: 'expert-' + i, expertise: ['security'],
  }));
  const full = selectConferenceRoster('full', 'security', [...experts, ...participants]);
  assert.equal(full.participants.length, 6);
  assert.equal(full.secondArchitect, true);
  for (const prompt of ['security', 'refund invoices', 'send emails', 'git push -f', 'git -C repo push origin +HEAD:main', 'git push origin :gone']) {
    assert.equal(selectConferenceRoster('test', prompt, participants).secondArchitect, true);
    assert.throws(() => selectConferenceRoster('test', prompt, [participants[0], { ...participants[0] }]), /second eligible/);
  }
});

test('review references are distinct and receipts identify the action and granted scopes', () => {
  const review: ConferenceRiskReview = {
    authorized: true, authorityEvidence: 'owner', grantedScopes: ['destructive-operation'],
    reviewerFamilies: ['codex', 'claude'], passed: true, evidence: ['one', 'two'],
  };
  const gate = (prompt: string, patch: Partial<ConferenceRiskReview> = {}) =>
    evaluateConferenceRiskGate(prompt, { ...review, ...patch }, independentPlan);
  const first = gate('delete A');
  assert.equal(first.decision, 'allow');
  assert.deepEqual(first, gate('delete A'));
  assert.notEqual(first.receiptId, gate('delete B').receiptId);
  assert.notEqual(first.receiptId, gate('delete A', { grantedScopes: ['payments', 'destructive-operation'] }).receiptId);
  assert.ok(!JSON.stringify(first).includes('delete A'));
  assert.equal(gate('delete A', { grantedScopes: ['destructive-operation', ...Array<ConferenceRiskCategory>(1)] }).decision, 'block');
  assert.equal(gate('delete A and send emails').decision, 'block');
  for (const evidence of [['one'], ['one', ' one '], ['one', 'two', 'three'], Array<string>(2)]) {
    assert.equal(gate('delete A', { evidence }).decision, 'block');
  }
  assert.equal(gate('delete A', { reviewerFamilies: ['codex', 'claude', 'codex'] }).decision, 'block');
});

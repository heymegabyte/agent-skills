import assert from 'node:assert/strict';
import test from 'node:test';
import { baselineArtifact, buildScorecards, correctiveWork, evaluatePromotion } from '../bin/control-plane-evaluation.ts';
import type { EvaluationRecord } from '../bin/control-plane-contracts.ts';

const record = (id: string, overrides: Partial<EvaluationRecord> = {}): EvaluationRecord => ({ evaluationId: id, runId: `run:${id}`, taskClass: 'implementation', agentVersion: '1', skillVersion: '1', promptPolicyVersion: '1', model: 'model-a', provider: 'provider-a', environment: 'fixture', evaluatorVersion: '1', accepted: true, escapedDefects: 0, rollbacks: 0, humanReworkMinutes: 0, cycleTimeMs: 100, costCentsExact: '7', safetyFindings: 0, recoverySucceeded: true, ...overrides });
test('mixed versions are scored separately with exact cost', () => {
  const cards = buildScorecards([record('a'), record('b', { skillVersion: '2', costCentsExact: '9' })]);
  assert.equal(cards.length, 2); assert.deepEqual(cards.map((c) => c.costCentsExact), ['7', '9']);
});
test('promotion remains experimental below sample threshold and rejects regressions', () => {
  const candidate = buildScorecards([record('a')])[0]!;
  assert.equal(evaluatePromotion(candidate, undefined, { minimumSamples: 2, minimumAcceptanceRate: 0.8, maximumRollbackRate: 0.1, maximumSafetyFindings: 0 }).status, 'experimental');
  const bad = buildScorecards([record('x', { accepted: false, rollbacks: 1 })])[0]!;
  assert.equal(evaluatePromotion(bad, candidate, { minimumSamples: 1, minimumAcceptanceRate: 0.8, maximumRollbackRate: 0.1, maximumSafetyFindings: 0 }).status, 'rejected');
});
test('corrective work deduplicates repeated findings', () => {
  assert.deepEqual(correctiveWork({ kind: 'regression', subject: 'agent:a', evidenceDigest: 'sha256:x', severity: 'high' }), correctiveWork({ kind: 'regression', subject: 'agent:a', evidenceDigest: 'sha256:x', severity: 'high' }));
});
test('unknown live evidence remains UNVERIFIED in baseline', () => {
  const artifact = baselineArtifact({ records: [record('a')] }, '2026-11-23T00:00:00Z');
  assert.equal(artifact.status, 'UNVERIFIED'); assert.match(artifact.integrityDigest, /^sha256:/);
});

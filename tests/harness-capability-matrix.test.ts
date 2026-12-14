import { operationalChangeDirectory } from '../bin/compile-operational-change-trace.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const root = join(import.meta.dirname, '..');
const schema = JSON.parse(readFileSync(join(root, 'schemas/harness-capability-matrix.schema.json'), 'utf8'));
interface Signal { status: string; evidence: string }
interface Target {
  id: string;
  installedPresence: Signal;
  nativePromptHook: Signal;
  explicitWrapper: Signal;
  authenticatedAvailability: Signal;
  liveProviderExecution: Signal;
  evidenceStrength: string[];
  blockers: string[];
}
interface Matrix {
  targets: Target[];
  probePolicy: { secretsExposed: boolean };
  summary: Record<string, number>;
  claimLimits: string[];
}
const matrix: Matrix = JSON.parse(readFileSync(join(operationalChangeDirectory(root), 'evidence/task-9.4-capability-matrix.json'), 'utf8'));

test('task 9.4 capability matrix is schema-valid and keeps evidence strengths distinct', () => {
  assert.deepEqual(validateSchemaInstance(schema, matrix), []);
  assert.deepEqual(matrix.targets.map((target: { id: string }) => target.id), ['codex', 'claude', 'gemini', 'opencode', 'paperclip', 'openclaw']);
  assert.deepEqual(matrix.targets.filter((target: { nativePromptHook: { status: string } }) => target.nativePromptHook.status === 'passed').map((target: { id: string }) => target.id), ['claude']);
  assert.ok(matrix.targets.every((target: { explicitWrapper: { status: string } }) => target.explicitWrapper.status === 'passed'));
  assert.ok(matrix.targets.every((target: { liveProviderExecution: { status: string }; evidenceStrength: string[] }) => target.liveProviderExecution.status !== 'passed' && !target.evidenceStrength.includes('live-provider')));
  assert.equal(matrix.summary.liveExecutionsObserved, 0);
  assert.equal(matrix.probePolicy.secretsExposed, false);
});


test('the offline receipt rejects inconsistent evidence and summary counts', () => {
  const invalid = (label: string, change: (copy: typeof matrix) => void) => {
    const copy = structuredClone(matrix);
    change(copy);
    assert.ok(validateSchemaInstance(schema, copy).length > 0, label);
  };
  for (const field of Object.keys(matrix.summary)) {
    invalid(field, copy => { copy.summary[field]++; });
  }
  for (const [index, target] of matrix.targets.entries()) {
    const row = (name: string, mutate: (entry: typeof target) => void) =>
      invalid(target.id + ' ' + name, copy => mutate(copy.targets[index]));
    row('alias', entry => { entry.id = matrix.targets[(index + 1) % matrix.targets.length].id; });
    row('absent', entry => { entry.installedPresence.status = 'absent'; });
    row('wrapper', entry => { entry.explicitWrapper.status = 'partial'; });
    row('hook', entry => { entry.nativePromptHook.status = target.id === 'claude' ? 'not-supported' : 'passed'; });
    row('execution', entry => { entry.liveProviderExecution.status = 'passed'; });
    row('live strength', entry => { entry.evidenceStrength.push('live-provider'); });
    row('blank evidence', entry => { entry.authenticatedAvailability.evidence = '   '; });
    row('missing blocker', entry => { entry.blockers = []; });
    row('empty blocker', entry => { entry.blockers = ['\t']; });
    row('claim', entry => {
      entry.authenticatedAvailability.status = target.authenticatedAvailability.status === 'available' ? 'unverified' : 'available';
    });
    for (const strength of target.evidenceStrength) {
      row('missing ' + strength, entry => { entry.evidenceStrength = entry.evidenceStrength.filter((v: string) => v !== strength); });
    }
    for (const strength of ['native-hook-fixture', 'authenticated-capability']) {
      if (!target.evidenceStrength.includes(strength)) row('extra ' + strength, entry => { entry.evidenceStrength.push(strength); });
    }
  }
  invalid('whitespace claim', copy => { copy.claimLimits = ['  ']; });
  invalid('coherent row, stale tally', copy => {
    copy.targets[0].authenticatedAvailability.status = 'unavailable';
    copy.targets[0].evidenceStrength = ['installed-presence', 'controlled-wrapper'];
  });
  const reordered = structuredClone(matrix);
  reordered.targets.reverse();
  assert.deepEqual(validateSchemaInstance(schema, reordered), []);
});

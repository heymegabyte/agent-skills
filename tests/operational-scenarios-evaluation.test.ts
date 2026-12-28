import { operationalChangeDirectory } from '../bin/compile-operational-change-trace.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { evaluateOperationalScenarios, verifyOperationalEvaluation } from '../bin/evaluate-operational-scenarios.ts';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const root = join(import.meta.dirname, '..');
const schema = JSON.parse(readFileSync(join(root, 'schemas/operational-evaluation-report.schema.json'), 'utf8'));
const committed = JSON.parse(readFileSync(join(operationalChangeDirectory(root), 'evidence/task-10.1-evaluation.json'), 'utf8'));

test('task 10.1 scenarios produce the committed schema-valid requirement-level evaluation', async () => {
  const actual = await evaluateOperationalScenarios();
  assert.deepEqual(validateSchemaInstance(schema, actual), []);
  assert.deepEqual(actual, committed);
  assert.deepEqual(actual.results.map((result) => result.scenarioId), [
    'one-sentence-mcp-catalog', 'single-provider-fallback', 'narrow-bug-fix', 'scoped-correction',
  ]);
  assert.ok(actual.results.every((result) => result.status === 'PASS' && result.proportionality.status === 'PASS'));
  assert.equal(actual.results.find((result) => result.scenarioId === 'single-provider-fallback')?.provenance.independent, false);
});

test('controlled evidence excludes fabricated independence and provider attribution', () => {
  const report = structuredClone(committed);
  report.results[1].provenance.independent = true;
  assert.ok(validateSchemaInstance(schema, report).length);
  report.results[1].provenance.independent = false;
  report.results[1].provenance.providerFamilies = ['claude'];
  assert.ok(validateSchemaInstance(schema, report).length);
  report.results[1].provenance.providerFamilies = ['codex'];
  report.results[2].provenance.providerFamilies = ['codex'];
  assert.ok(validateSchemaInstance(schema, report).length);
});

test('empty observations and unknown evaluation identities cannot carry a pass', () => {
  const report = structuredClone(committed);
  report.results[0].assertions[0].observed = '  ';
  assert.ok(validateSchemaInstance(schema, report).length);
  report.results[0].assertions[0].observed = 'observed';
  report.evaluationId = 'unrelated-test';
  assert.ok(validateSchemaInstance(schema, report).length);
});

test('the standalone evaluator releases its own checkouts', (t) => {
  const scratch = mkdtempSync(join(tmpdir(), 'controlled-evaluator-'));
  t.after(() => rmSync(scratch, { force: true, recursive: true }));
  const result = spawnSync(process.execPath, [join(root, 'bin/evaluate-operational-scenarios.ts')], {
    encoding: 'utf8', env: { ...process.env, TMPDIR: scratch, TEMP: scratch, TMP: scratch },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), committed);
  assert.deepEqual(readdirSync(scratch).filter(name => name.startsWith('operational-evaluation-')), []);
});

test('replay binds scenario identity, observations and exact fixture bytes', async () => {
  await verifyOperationalEvaluation(committed);
  const repeated = structuredClone(committed);
  repeated.results[1].scenarioId = 'scoped-correction';
  repeated.results[1].provenance.providerFamilies = [];
  await assert.rejects(verifyOperationalEvaluation(repeated), /replay|Invalid operational evaluation/);
  const shifted = structuredClone(committed);
  shifted.results[0].assertions[0].observed = 'Unsupported claim';
  await assert.rejects(verifyOperationalEvaluation(shifted), /replay/);
  const changed = structuredClone(committed);
  changed.execution.fixtureDigests[0].sha256 = '0'.repeat(64);
  await assert.rejects(verifyOperationalEvaluation(changed), /replay/);
});

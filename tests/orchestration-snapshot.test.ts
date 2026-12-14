import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';
import { RUN_PHASES } from '../bin/orchestration-run-state.ts';
import { snapshotFixtures } from './orchestration-snapshot-fixtures.ts';

const schema = JSON.parse(readFileSync(new URL('../schemas/orchestration-run.schema.json', import.meta.url), 'utf8'));
const fixtures = snapshotFixtures();
test('published phases match runtime order', () => assert.deepEqual(schema.$defs.phase.enum, RUN_PHASES));
for (const [name, state] of Object.entries(fixtures.valid)) {
  test('schema permits ' + name, () => assert.deepEqual(validateSchemaInstance(schema, state), []));
}
for (const [name, state] of Object.entries(fixtures.invalid)) {
  test('schema rejects ' + name, () => assert.ok(validateSchemaInstance(schema, state).length));
}

test('invalid shape cannot be persisted or reloaded with a recomputed digest', async t => {
  const { digest, saveRunState, loadRunState } = await import('../bin/orchestration-run-state.ts');
  const { mkdtempSync, rmSync, writeFileSync, existsSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const home = mkdtempSync(join(tmpdir(), 'run-shape-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const path = join(home, 'state.json');
  const { stateDigest: _old, ...payload } = fixtures.valid.initial;
  const changed = { ...payload, phaseEvidence: { forged: true } };
  const invalid = { ...changed, stateDigest: digest(changed) } as unknown as typeof fixtures.valid.initial;
  assert.throws(() => saveRunState(path, invalid), /schema|phase evidence/);
  assert.equal(existsSync(path), false);
  writeFileSync(path, JSON.stringify(invalid));
  assert.throws(() => loadRunState(path), /schema|phase evidence/);
});

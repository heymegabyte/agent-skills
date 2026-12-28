import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { catalogPlan, runTests } from './run-catalog.mjs';

const scripts = JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).scripts;

test('root npm test runs the catalog and covers previously unassigned files', () => {
  assert.equal(scripts.test, 'npm run check:catalog');
  assert.ok(scripts['check:catalog'].split(' && ').includes('node tests/run-catalog.mjs'));
  const plan = catalogPlan();
  for (const file of ['model-openspec-planner.test.ts', 'operational-scenarios-evaluation.test.ts', 'swarm-execution-kernel.test.ts', 'mcp-golden.test.mjs', 'durability-evaluation.test.ts']) {
    assert.ok(plan.node.includes('tests/' + file), file);
  }
  assert.ok(plan.python.includes('tests/fleet-checkout-switch.test.py'));
  assert.equal(plan.node.includes('tests/context-graph-live.test.ts'), false);
  assert.equal(plan.node.includes('tests/evidence-gated-orchestrator.test.ts'), false);
  assert.equal(plan.python.includes('tests/doctrine-continuity.test.py'), false);
});

test('discover new test files and reject broken dedicated assignments', () => {
  const original = catalogPlan();
  const files = [...original.node, ...original.python, ...original.assigned];
  assert.equal(files.length, new Set(files).size);
  const added = catalogPlan([...files, 'tests/new.test.cjs', 'tests/new.test.py']);
  assert.ok(added.node.includes('tests/new.test.cjs'));
  assert.ok(added.python.includes('tests/new.test.py'));
  assert.throws(() => catalogPlan(files.filter(file => file !== 'tests/governed-handoff.test.ts')), /governed-handoff/);
  assert.throws(() => catalogPlan(files, { ...scripts, 'check:governed-handoff': 'echo tests/governed-handoff.test.ts' }), /governed-handoff/);
  assert.throws(() => catalogPlan(files, { ...scripts, 'check:catalog': 'node tests/run-catalog.mjs' }), /check:hydration/);
  assert.throws(() => catalogPlan([...files, 'tests/unhandled.test.rb']), /unhandled/);
});

test('child failures propagate and stop later suites', t => {
  const dir = mkdtempSync(join(tmpdir(), 'catalog suite '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bad = join(dir, 'bad.test.py');
  const good = join(dir, 'good.test.mjs');
  writeFileSync(bad, 'raise SystemExit(7)\n');
  writeFileSync(good, 'process.exitCode = 1;\n');
  const calls = [];
  const run = (command, args) => {
    calls.push(command);
    return spawnSync(command, args, { env: { PATH: process.env.PATH }, encoding: 'utf8' });
  };
  assert.equal(runTests({ python: [bad], node: [good] }, run), 7);
  assert.deepEqual(calls, ['python3']);
  assert.equal(runTests({ python: [], node: [good] }, run), 1);
  assert.equal(runTests({ python: [], node: [good] }, () => ({ status: null, signal: 'SIGTERM' })), 1);
});

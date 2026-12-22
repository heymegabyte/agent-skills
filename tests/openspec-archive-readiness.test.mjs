import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { globSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import test from 'node:test';

function inventory(root) {
  const change = readdirSync(resolve(root, 'changes'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && entry.name !== 'archive' && !entry.name.startsWith('.'))
    .map(entry => entry.name);
  const spec = globSync('*/**/spec.md', { cwd: resolve(root, 'specs') })
    .map(path => dirname(path).replaceAll('\\', '/'));
  return { change, spec };
}

function checkReport(report, expected) {
  assert.ok(Array.isArray(report.items) && report.items.length > 0, 'Empty OpenSpec validation report');
  const total = expected.change.length + expected.spec.length;
  assert.equal(report.items.length, total);
  assert.deepEqual(report.summary.totals, { items: total, passed: total, failed: 0 });
  for (const [type, ids] of Object.entries(expected)) {
    const reported = report.items.filter(item => item.type === type).map(item => item.id);
    assert.deepEqual(reported.sort(), [...ids].sort(), 'OpenSpec inventory mismatch for ' + type);
    assert.deepEqual(report.summary.byType[type], { items: ids.length, passed: ids.length, failed: 0 });
  }
  const failures = [];
  for (const item of report.items) {
    assert.equal(item.valid, true, item.id);
    assert.ok(Array.isArray(item.issues), item.id);
    for (const issue of item.issues) {
      assert.equal(typeof issue.message, 'string');
      assert.ok(['INFO', 'WARNING'].includes(issue.level), item.id + ': ' + issue.message);
      if (/archive would refuse/i.test(issue.message)) {
        failures.push(`${item.id} (${issue.path}) ${issue.message}`);
      }
    }
  }
  assert.equal(failures.length, 0, failures.join('\n'));
}

test('archive refusal overrides a successful validation status', () => {
  const issue = { level: 'INFO', path: 'sample/spec.md', message: 'Archive would refuse this delta: missing target' };
  const item = { id: 'example', type: 'change', valid: true, issues: [issue] };
  const expected = { change: ['example'], spec: [] };
  const totals = { items: 1, passed: 1, failed: 0 };
  const byType = { change: totals, spec: { items: 0, passed: 0, failed: 0 } };
  const report = { items: [item], summary: { totals, byType } };
  assert.throws(() => checkReport(report, expected), /example .*missing target/);
  issue.message = 'Unrelated advisory';
  checkReport(report, expected);
  assert.throws(() => checkReport({ ...report, items: [] }, expected), /Empty OpenSpec/);
  assert.throws(() => checkReport({ ...report, items: [item, item] }, expected), assert.AssertionError);
});

test('active OpenSpec changes have no predicted archive refusals', t => {
  const result = spawnSync('openspec', ['validate', '--all', '--strict', '--json', '--no-interactive'], {
    cwd: new URL('../', import.meta.url),
    encoding: 'utf8',
    env: { ...process.env, OPENSPEC_TELEMETRY: '0' },
    maxBuffer: 8 * 1024 * 1024,
    timeout: 60_000,
  });
  if (result.error?.code === 'ENOENT') return t.skip('OpenSpec CLI unavailable');
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  checkReport(JSON.parse(result.stdout), inventory(resolve(import.meta.dirname, '../openspec')));
});

test('a self-consistent report cannot substitute one change or baseline for another', () => {
  const expected = { change: ['one', 'two'], spec: ['nested/one'] };
  const counts = items => ({ items, passed: items, failed: 0 });
  const report = {
    items: [
      { id: 'two', type: 'change', valid: true, issues: [] },
      { id: 'nested/one', type: 'spec', valid: true, issues: [] },
      { id: 'one', type: 'change', valid: true, issues: [] },
    ],
    summary: { totals: counts(3), byType: { change: counts(2), spec: counts(1) } },
  };
  checkReport(report, expected);
  for (const mutate of [
    copy => { copy.items[0].id = 'one'; },
    copy => { copy.items[1].id = 'one'; },
    copy => { copy.items[1].type = 'change'; },
    copy => { copy.items[0].type = 'other'; },
    copy => { copy.summary.totals.failed = 1; },
    copy => { copy.summary.byType.change.passed = 1; },
    copy => { copy.items[0].issues.push({ level: 'ERROR', message: 'contradictory success' }); },
  ]) {
    const copy = structuredClone(report);
    mutate(copy);
    assert.throws(() => checkReport(copy, expected), assert.AssertionError);
  }
});

test('discover scaffolds and nested baselines without archive or hidden directories', t => {
  const root = mkdtempSync(resolve(tmpdir(), 'openspec-inventory-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['changes/first', 'changes/archive/old', 'changes/.private', 'specs/web/login'])
    mkdirSync(resolve(root, dir), { recursive: true });
  writeFileSync(resolve(root, 'changes/first/.openspec.yaml'), 'schema: spec-driven\n');
  writeFileSync(resolve(root, 'specs/web/login/spec.md'), '# Login\n');
  assert.deepEqual(inventory(root), { change: ['first'], spec: ['web/login'] });
});

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

function checkReport(report) {
  assert.ok(Array.isArray(report.items) && report.items.length > 0, 'Empty OpenSpec validation report');
  assert.equal(report.items.length, report.summary.totals.items);
  const failures = [];
  for (const item of report.items) {
    assert.equal(item.valid, true, item.id);
    assert.ok(Array.isArray(item.issues), item.id);
    for (const issue of item.issues) {
      assert.equal(typeof issue.message, 'string');
      if (/archive would refuse/i.test(issue.message)) {
        failures.push(`${item.id} (${issue.path}) ${issue.message}`);
      }
    }
  }
  assert.equal(failures.length, 0, failures.join('\n'));
}

test('archive refusal overrides a successful validation status', () => {
  const issue = { level: 'INFO', path: 'sample/spec.md', message: 'Archive would refuse this delta: missing target' };
  const item = { id: 'example', valid: true, issues: [issue] };
  const report = { items: [item], summary: { totals: { items: 1 } } };
  assert.throws(() => checkReport(report), /example .*missing target/);
  issue.message = 'Unrelated advisory';
  checkReport(report);
  assert.throws(() => checkReport({ ...report, items: [] }), /Empty OpenSpec/);
  assert.throws(() => checkReport({ ...report, items: [item, item] }), assert.AssertionError);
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
  checkReport(JSON.parse(result.stdout));
});

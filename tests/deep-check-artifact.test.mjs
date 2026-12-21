import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';

const cwd = join(import.meta.dirname, '..');
const parsed = spawnSync('python3', ['-c',
  'import json, sys, yaml; print(json.dumps(yaml.safe_load(sys.stdin)["jobs"]["check"]["steps"]))',
], { input: readFileSync(join(cwd, '.github/workflows/deep-check.yml')), encoding: 'utf8' });
assert.equal(parsed.status, 0, parsed.stderr);
const steps = JSON.parse(parsed.stdout);
const scan = steps.find(step => step.run?.includes('deep-check-knip-jscpd.sh'));
const upload = steps.find(step => step.uses?.startsWith('actions/upload-artifact@'));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'deep check artifact '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'deep-check'));
  writeFileSync(join(root, 'deep-check/stale.txt'), 'prior run');
  writeFileSync(join(root, 'npx'), `#!/usr/bin/env node
const fs = require('node:fs');
const out = process.argv[process.argv.indexOf('--output') + 1];
fs.mkdirSync(out, {recursive:true});
const report = { statistics: { total: { sources: 1, clones: 0 } }, duplicates: [] };
fs.writeFileSync(out + '/jscpd-report.json', process.env.MODE === 'bad' ? '{}' : JSON.stringify(report));
if (process.env.MODE === 'error') process.exit(17);
`, { mode: 0o755 });
  return (mode) => {
    const output = join(root, 'step output');
    writeFileSync(output, '');
    const result = spawnSync('bash', ['-e', '-o', 'pipefail', '-c', scan.run], {
      cwd, encoding: 'utf8', timeout: 15000,
      env: { PATH: [root, process.env.PATH].join(delimiter), HOME: root, MODE: mode,
        GITHUB_OUTPUT: output, RUNNER_TEMP: root },
    });
    assert.ifError(result.error);
    return { ...result, output: readFileSync(output, 'utf8') };
  };
}

test('upload requires a successful scan and a nonempty report directory', () => {
  assert.equal(scan.id, 'scan');
  assert.equal(upload.if, "success() && steps.scan.outputs.reports != ''");
  assert.equal(upload.with.path, '${{ steps.scan.outputs.reports }}');
  assert.equal(upload.with['if-no-files-found'], 'error');
});

test('repeated scans select only the current validated report', t => {
  const run = fixture(t);
  const seen = new Set();
  for (let i = 0; i < 2; i++) {
    const result = run('ok');
    assert.equal(result.status, 0, result.stderr);
    const path = result.stdout.match(/^reports: (.+)$/m)[1];
    assert.equal(result.output, 'reports=' + path + '\n');
    assert.equal(JSON.parse(readFileSync(join(path, 'jscpd/jscpd-report.json'))).statistics.total.sources, 1);
    seen.add(path);
  }
  assert.equal(seen.size, 2);
});

test('failed scans and invalid reports produce no artifact output', t => {
  const run = fixture(t);
  for (const [mode, code] of [['error', 17], ['bad', 2]]) {
    const result = run(mode);
    assert.equal(result.status, code, result.stderr);
    assert.equal(result.output, '');
  }
});

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'rules # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'bin'));
  const script = join(root, 'bin/audit-contradictions.mjs');
  copyFileSync(new URL('../bin/audit-contradictions.mjs', import.meta.url), script);
  if (files) {
    mkdirSync(join(root, 'rules'));
    for (const [file, contents] of Object.entries(files)) writeFileSync(join(root, 'rules', file), contents);
  }
  return (...flags) => spawnSync(process.execPath, [script, '--ci', ...flags], { encoding: 'utf8' });
}

function report(run) {
  const result = run('--json');
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.stdout);
  assert.equal(data.totalCandidates, data.candidates.length);
  return data.candidates;
}

test('physical locations survive metadata, comments and examples', t => {
  const yes = 'Enable `edge-cache` → `public` pages.';
  const run = fixture(t, {
    'b.md': 'Disable edge-cache public pages.',
    'a.md': ['---', 'title: ' + yes, '---', '~~~js', yes, '~~~', '<!--', yes, '-->',
      '````', '```', yes, '````', '- ' + yes, 'See: ' + yes].join('\r\n'),
    'CHANGELOG.md': yes,
  });
  const pairs = report(run);
  assert.deepEqual(report(run), pairs);
  assert.deepEqual(pairs, [{
    fileA: 'a.md', lineA: 14, textA: yes, fileB: 'b.md', lineB: 1,
    textB: 'Disable edge-cache public pages.', shared: ['edge-cache', 'public', 'pages'],
    vendorClash: null, confidence: 'HIGH',
  }]);
  assert.match(run().stdout, /HIGH/);
});

test('only positive unambiguous alternatives clash', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Use lefthook.\nUse classes.\nUse vitest or jest.',
    'b.md': 'Never use husky.\nPrefer husky.\nUse resend.\nUse jest.',
  }));
  assert.deepEqual(pairs.map(c => [c.vendorClash, c.confidence]), [['lefthook vs husky', 'HIGH']]);
});

test('opposing directives need two distinct terms across files', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Must not include private headers.\nInclude private headers.\nAdd pages pages.',
    'b.md': 'Include private headers.\nRemove pages pages.',
  }));
  assert.deepEqual(pairs.map(c => [c.lineA, c.lineB, c.confidence]), [[1, 1, 'MEDIUM']]);
});

test('large piped reports are complete', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Always include public headers.\n'.repeat(30),
    'b.md': 'Never include public headers.\n'.repeat(30),
  }));
  assert.equal(pairs.length, 900);
});

test('input failures do not yield clean reports', t => {
  for (const files of [null, {}, { 'invalid.md': Buffer.from([255]) }]) {
    const result = fixture(t, files)('--json');
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /rules/);
  }
});

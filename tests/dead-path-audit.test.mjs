import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const script = join(import.meta.dirname, '../bin/audit-dead-paths.mjs');
const doc = header => '---\n' + header + '\n---\n# Example\n';

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'dead paths '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  const run = (...args) => {
    const result = spawnSync(process.execPath, [script, '--root', root, '--json', ...args], {
      cwd: root, encoding: 'utf8', timeout: 30000, maxBuffer: 4 * 1024 * 1024,
    });
    assert.ifError(result.error);
    return result;
  };
  return { root, run };
}

test('detect inline, single-quoted and commented paths across router sources and submodules', t => {
  const { root, run } = fixture(t, {
    'bin/skill-router.py': 'raise Exception("fixture code executed")',
    'rules/demo.md': doc("paths: ['concern:gone', 'stack:unknown', '*.md']"),
    '01-start/SKILL.md': doc("paths:\n  - 'stack:gone' # disabled").replaceAll('\n', '\r\n'),
    '01-start/guide.md': doc('paths: [org:missing]'),
    'extra/SKILL.md': doc('paths: [stack:missing]'),
    'skills/test/SKILL.md': doc("name: test\npaths: [org:absent]"),
    'rules/nested.md': doc('extra:\n  paths: [stack:other]') + 'paths: [org:missing]',
  });
  symlinkSync('../01-start', join(root, 'skills/start'));
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  const { summary, findings } = JSON.parse(result.stdout);
  assert.equal(summary.dead, 5);
  assert.ok(summary.liveStacks.includes('unknown'));
  assert.deepEqual(findings.map(item => [item.file, item.path]), [
    ['01-start/SKILL.md', 'stack:gone'], ['01-start/guide.md', 'org:missing'],
    ['extra/SKILL.md', 'stack:missing'], ['rules/demo.md', 'concern:gone'],
    ['skills/test/SKILL.md', 'org:absent'],
  ]);
  const ci = run('--ci');
  assert.equal(ci.status, 1);
  assert.equal(ci.stdout, result.stdout);
});

test('live concerns, org flags and stacks match exactly', t => {
  const { run } = fixture(t, {
    'rules/demo.md': doc('paths: [concern:software-project, org:website_build, stack:react-vite, stack:unknown]'),
  });
  const result = run('--ci');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).findings, []);
});

test('malformed, empty and incomplete inventories never appear clean', t => {
  for (const files of [{}, ...['paths: org:gone', 'paths: []\npaths: []', 'paths: [false]'].map(header => ({
    'rules/first.md': doc('paths: [org:gone]'), 'rules/last.md': doc(header),
  }))]) {
    const result = fixture(t, files).run('--ci');
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr.trim());
  }
});

test('CI writes all findings before exiting', t => {
  const paths = Array.from({ length: 1500 }, (_, i) => 'stack:missing-' + i);
  const { run } = fixture(t, { 'rules/demo.md': doc('paths: ' + JSON.stringify(paths)) });
  const result = run('--ci');
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings.map(row => row.path), paths);
});

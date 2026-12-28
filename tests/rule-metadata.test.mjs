import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/audit-rule-metadata.mjs', import.meta.url));
const doc = (fields, body = '# Title\n[MUST] Verify.') => `---\n${fields}\n---\n${body}\n`;

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'rule metadata # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [file, text] of Object.entries(files)) {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  return (...args) => {
    const result = spawnSync(process.execPath, [script, '--root', root, ...args], {
      cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 20000,
    });
    assert.ifError(result.error);
    return result;
  };
}

function report(run) {
  const { status, stdout, stderr } = run('--ci', '--json');
  assert.equal(status, 0, stderr);
  const data = JSON.parse(stdout);
  assert.equal(data.summary.flagged, data.findings.length);
  assert.ok(data.findings.every(f => f.confidence === 'MEDIUM'));
  return data;
}

test('read only leading YAML from the same catalog as the router', t => {
  const run = fixture(t, {
    'rules/rule.md': doc('name: "code-style" # author\nissued: 2026-01-01').replaceAll('\n', '\r\n'),
    'rules/legacy.md': '# Headerless',
    'rules/lookalike.md': '----\nname: foo\n---\n',
    '01-calc/SKILL.md': doc('name: >-\n  planning'),
    'extra/SKILL.md': doc('name: calc\nmetadata:\n  name: ignored'),
    'extra/nested/SKILL.md': doc('name: ignored'),
    'bin/skill-router.py': 'raise Exception("Unexpected fixture import")',
  });
  const data = report(run);
  assert.deepEqual(data.summary, { scanned: 5, flagged: 1, byKind: { 'non-gerund-name': 1 } });
  assert.equal(data.findings[0].file, 'extra/SKILL.md');
  assert.match(data.findings[0].detail, /calc/);
  assert.match(run().stdout, /flagged\s*:\s*1/);
});

test('bad metadata stays local and advisory', t => {
  const run = fixture(t, {
    'rules/b.md': doc('name: valid\nname: private'),
    'rules/c.md': doc('triggers: [123]'),
    'rules/a.md': '---\nname: unfinished',
    'rules/d.md': doc('name: building'),
  });
  const data = report(run);
  assert.deepEqual(data.summary.byKind, { 'invalid-frontmatter': 3 });
  assert.deepEqual(data.findings.map(f => f.file), ['rules/a.md', 'rules/b.md', 'rules/c.md']);
  assert.doesNotMatch(JSON.stringify(data), /private/);
});

test('stop summaries at quotes and headings, skip comments and fences', t => {
  const cases = [
    '# Title\n<!-- hidden -->\n### Heading\nExplanation.',
    '# Title\n>quote\nLater.',
    '~~~md\n# Example\nText\n~~~',
    '# Title\n    code\n## End',
    '# Title\n<!-- hidden\n-->\n説明です。',
    '# Title\n\n[should] Confirm.',
    '# Title\n[COULD] Confirm.',
  ];
  const run = fixture(t, Object.fromEntries(cases.map((body, i) => ['rules/' + i + '.md', doc('{}', body)])));
  const data = report(run);
  assert.deepEqual(data.summary.byKind, { 'missing-moscow': 5, 'no-summary': 4 });
});

test('a long report drains through a pipe before exit', t => {
  const files = Array.from({ length: 1000 }, (_, i) => ['rules/' + i + '.md', doc('name: bad', '# Title')]);
  const data = report(fixture(t, Object.fromEntries(files)));
  assert.equal(data.summary.scanned, 1000);
  assert.equal(data.summary.flagged, 3000);
});

test('empty catalog and invalid arguments yield no clean report', t => {
  const run = fixture(t, {});
  for (const args of [['--json'], ['--typo'], ['unexpected']]) {
    const result = run(...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr);
  }
});

test('blank root and redirected rule files cannot silently select a different catalog', t => {
  const run = fixture(t, { 'rules/valid.md': doc('{}') });
  assert.equal(run('--json', '--root', '').status, 2);
  const outer = mkdtempSync(join(tmpdir(), 'rule boundary '));
  t.after(() => rmSync(outer, { recursive: true, force: true }));
  mkdirSync(join(outer, 'catalog/rules'), { recursive: true });
  const outside = join(outer, 'other.md');
  writeFileSync(outside, doc('name: outside'));
  symlinkSync(outside, join(outer, 'catalog/rules/redirect.md'));
  const result = run('--json', '--root', join(outer, 'catalog'));
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.doesNotMatch(result.stderr, /import json, re, runpy/);
});

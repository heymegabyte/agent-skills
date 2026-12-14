import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/audit-skill-discoverability.mjs', import.meta.url));
const doc = (header, body = 'A description.') => `---\n${header}\n---\n# Title\n${body}\n`;

function catalog(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'skill audit '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'rules'));
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content);
  }
  return (...args) => {
    const result = spawnSync(process.execPath, [script, '--root', root, ...args], {
      cwd: root, encoding: 'utf8', timeout: 15000,
    });
    assert.ifError(result.error);
    return result;
  };
}

test('uses router YAML and counts distinct phrases on both kinds of skills', t => {
  const run = catalog(t, {
    'deploy-tools/SKILL.md': doc('triggers: ["deploy, please"] # comment').replaceAll('\n', '\r\n'),
    '01-browser-tools/SKILL.md': doc('triggers:\n  - browser tools\n  - " Browser Tools "'),
    'rules/notes.md': doc('triggers: [write notes, read notes]'),
    'rules/global.md': doc('paths: ["*"]'),
    'rules/required.md': doc('priority: "1"'),
    'rules/legacy.md': '# Without metadata',
    'nested/skill/SKILL.md': doc('name: ignored'),
  });
  const result = run('--json', '--ci');
  assert.equal(result.status, 0, result.stderr);
  const { summary, findings } = JSON.parse(result.stdout);
  assert.deepEqual(summary, {
    scanned: 6, flagged: 3, byKind: { 'thin-triggers': 2, 'trigger-equals-name': 1 },
  });
  assert.deepEqual(findings.map(f => f.file), [
    '01-browser-tools/SKILL.md', '01-browser-tools/SKILL.md', 'deploy-tools/SKILL.md',
  ]);
  assert.match(run().stdout, /Flagged total\s+: 3/);
});

test('isolates malformed metadata, keeps advisory default and gates HIGH only in CI', t => {
  const run = catalog(t, {
    'rules/a.md': doc('triggers: [first]\ntriggers: [second]'),
    'rules/b.md': doc('triggers: [123]'),
    'rules/c.md': '---\nname: unfinished',
    'rules/d.md': doc('metadata:\n  triggers: [nested]'),
    'rules/e.md': doc('triggers: ["  "]'), 'rules/f.md': doc('{}'),
  });
  const result = run('--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.summary.byKind, { 'invalid-frontmatter': 4, 'no-triggers': 2 });
  assert.ok(report.findings.every(f => f.confidence === 'HIGH'));
  const gate = run('--json', '--ci');
  assert.equal(gate.status, 1);
  assert.equal(gate.stdout, result.stdout);
});

test('only visible introductory text counts before the next heading', t => {
  const run = catalog(t, {
    'rules/a.md': doc('priority: 1', '<!--\nhidden\n-->\n~~~js\ncode\n~~~\n> quote\n### Topic\nLater'),
    'rules/b.md': doc('priority: 1', '<!-- note -->\n説明です。'),
    'rules/c.md': doc('priority: 1', '```md\n# example\ncontent\n```'),
  });
  const result = run('--json', '--ci');
  assert.equal(result.status, 0, result.stderr);
  const { findings } = JSON.parse(result.stdout);
  assert.deepEqual(findings.map(f => [f.file, f.kind]), [
    ['rules/a.md', 'no-summary'], ['rules/c.md', 'no-summary'],
  ]);
});

test('usage and empty catalog errors cannot appear as clean reports', t => {
  const run = catalog(t, {});
  for (const args of [['--unknown'], ['--json']]) {
    const result = run(...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr);
  }
});

test('only the historical rules index can declare an empty list on a conditional rule', t => {
  for (const [file, header, body, status, byKind] of [
    ['rules/CHANGELOG.md', 'triggers: []', undefined, 0, {}],
    ['rules/CHANGELOG.md', 'triggers: []', '', 0, { 'no-summary': 1 }],
    ['rules/CHANGELOG.md', 'priority: 3', undefined, 1, { 'no-triggers': 1 }],
    ['rules/CHANGELOG.md', 'triggers: {}', undefined, 1, { 'invalid-frontmatter': 1 }],
    ['rules/history.md', 'triggers: []', undefined, 1, { 'no-triggers': 1 }],
  ]) {
    const result = catalog(t, { [file]: doc(header, body) })('--ci', '--json');
    assert.equal(result.status, status, result.stderr || result.stdout);
    assert.deepEqual(JSON.parse(result.stdout).summary.byKind, byKind);
  }
});

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/audit-trigger-collisions.mjs', import.meta.url));
const doc = header => '---\n' + header + '\n---\n# Guide\n';
const pair = (trigger, ...files) => ({ trigger, files, confidence: 'HIGH' });

function catalog(t, files, links = {}) {
  const root = mkdtempSync(join(tmpdir(), 'trigger audit # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'rules'));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  for (const [file, target] of Object.entries(links)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    symlinkSync(target, join(root, file), 'dir');
  }
  return (...args) => {
    const result = spawnSync(process.execPath, [script, '--root', root, ...args], {
      cwd: root, encoding: 'utf8', timeout: 15000, maxBuffer: 4 * 1024 * 1024,
    });
    assert.ifError(result.error);
    return result;
  };
}

test('first items, quoted commas, comments, CRLF and both skill directory styles', t => {
  const run = catalog(t, {
    'rules/z.md': doc('triggers:\n  - Deploy\n  - " Test, please " # one phrase\n  - Deploy'),
    'rules/a.md': doc('triggers: ["deploy", "test, please", extra] # comment').replaceAll('\n', '\r\n'),
    '01-site/SKILL.md': doc('triggers:\n- DEPLOY\n- foo'),
    'article/SKILL.md': doc('triggers:\n  - >-\n    test,\n    please'),
    'nested/other/SKILL.md': doc('triggers: [deploy]'),
    'rules/notes.md': '--- title\ntriggers: [deploy]\n---\n',
    'rules/empty.md': doc('triggers: []'),
    'rules/example.md': doc('custom:\n  triggers: [deploy]') + '\ntriggers: [deploy]\n',
  });
  const expected = {
    summary: { filesDiscovered: 7, filesWithTriggers: 4, distinctTriggers: 4, collisionCount: 2, highCollisions: 2 },
    collisions: [
      pair('deploy', '01-site/SKILL.md', 'rules/a.md', 'rules/z.md'),
      pair('test, please', 'article/SKILL.md', 'rules/a.md', 'rules/z.md'),
    ],
  };
  for (const ci of [false, true]) {
    const result = run('--json', ...(ci ? ['--ci'] : []));
    assert.equal(result.status, Number(ci), result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), expected);
  }
  const human = run('--ci');
  assert.equal(human.status, 1);
  assert.match(human.stdout, /"test, please".*HIGH/);
});

test('repeat within one file and distinct internal whitespace do not collide', t => {
  const run = catalog(t, {
    'rules/a.md': doc('triggers: ["A B", " a b ", "test, please"]'),
    'rules/b.md': doc('triggers: ["a  b", test, please]'),
  });
  const result = run('--ci', '--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.collisions, []);
  assert.equal(report.summary.distinctTriggers, 5);
  assert.doesNotMatch(run().stdout, /unambiguous/i);
});

test('sort by distinct file count then stable phrase order even for object-like keys', t => {
  const run = catalog(t, {
    'rules/second.md': doc('triggers: [__proto__, constructor, alpha, Z]'),
    'rules/first.md': doc('triggers: [__proto__, constructor, alpha, Z]'),
    'rules/third.md': doc('triggers: [z]'),
  });
  const result = run('--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.collisions.map(row => row.trigger), ['z', '__proto__', 'alpha', 'constructor']);
  assert.deepEqual(report.collisions[0].files, ['rules/first.md', 'rules/second.md', 'rules/third.md']);
});

test('malformed metadata and empty scans cannot return clean or partial reports', t => {
  for (const text of [doc('triggers: deploy'), doc('triggers: [""]'), doc('triggers: [a]\ntriggers: [b]'), '---\ntriggers: [a]']) {
    const run = catalog(t, { 'rules/good.md': doc('triggers: [a]'), 'rules/bad.md': text });
    const result = run('--json', '--ci');
    assert.equal(result.status, 2);
    assert.match(result.stderr, /rules\/bad\.md/);
    assert.equal(result.stdout, '');
  }
  assert.equal(catalog(t, {})('--json').status, 2);
});

test('invalid arguments fail even when valid files are present', t => {
  const run = catalog(t, { 'rules/good.md': doc('triggers: [x]') });
  for (const flags of [['--unknown'], ['--root'], ['--root', ' '], ['extra']]) {
    const result = run('--json', ...flags);
    assert.equal(result.status, 2);
    assert.ok(result.stderr.trim());
    assert.equal(result.stdout, '');
  }
});

test('CI stdout remains complete beyond the pipe buffer', t => {
  const phrases = Array.from({ length: 2400 }, (_, i) => 'trigger-' + i);
  const source = doc('triggers: ' + JSON.stringify(phrases));
  const run = catalog(t, { 'rules/a.md': source, 'rules/b.md': source });
  const result = run('--json', '--ci');
  assert.equal(result.status, 1, result.stderr);
  assert.ok(Buffer.byteLength(result.stdout) > 65536);
  const report = JSON.parse(result.stdout);
  assert.equal(report.collisions.length, phrases.length);
  assert.equal(report.summary.highCollisions, phrases.length);
});

test('portable triggers use the selected root and count root aliases once', t => {
  const run = catalog(t, {
    '01-site/SKILL.md': doc('name: site\ntriggers: [deploy]'),
    'rules/check.md': doc('triggers: [deploy]'),
    'skills/check/SKILL.md': doc('name: check\ntriggers: [Deploy]'),
    '.hidden/SKILL.md': doc('triggers: [deploy]'),
    'node_modules/SKILL.md': doc('triggers: [deploy]'),
    'skills/.draft/SKILL.md': doc('triggers: [deploy]'),
    'skills/node_modules/SKILL.md': doc('triggers: [deploy]'),
  }, { 'skills/site': '../01-site' });
  const result = run('--json', '--ci');
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    summary: { filesDiscovered: 3, filesWithTriggers: 3, distinctTriggers: 1, collisionCount: 1, highCollisions: 1 },
    collisions: [pair('deploy', '01-site/SKILL.md', 'rules/check.md', 'skills/check/SKILL.md')],
  });
});

test('a portable-only catalog can pass without a root skill', t => {
  const run = catalog(t, { 'skills/site/SKILL.md': doc('name: site\ntriggers: [deploy]') });
  const result = run('--json', '--ci');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).summary.filesWithTriggers, 1);
});

test('invalid portable identities and unresolved aliases fail without partial output', t => {
  const good = { 'rules/check.md': doc('triggers: [deploy]') };
  for (const run of [
    catalog(t, { ...good, 'skills/site/SKILL.md': doc('name: other') }),
    catalog(t, { ...good, 'skills/site/SKILL.md': '# Missing metadata' }),
    catalog(t, { ...good, 'skills/site/SKILL.md': doc('name: site\ntriggers: deploy') }),
    catalog(t, good, { 'skills/site': '../missing' }),
  ]) {
    const result = run('--json');
    assert.equal(result.status, 2);
    assert.match(result.stderr, /skills\/site/);
    assert.equal(result.stdout, '');
  }
});

test('the repository audit covers the offline router catalog and all shared phrases', () => {
  const root = dirname(dirname(script));
  const discovery = spawnSync('python3', ['-B', '-c', `
import json, runpy
catalog = runpy.run_path("bin/skill-router.py")["discover_skills"]()
print(json.dumps([[row["path"], row["triggers"]] for row in catalog]))
`], { cwd: root, env: { ...process.env, AGENT_SKILLS_ROOT: root }, encoding: 'utf8', timeout: 30000 });
  assert.ifError(discovery.error);
  assert.equal(discovery.status, 0, discovery.stderr);
  const entries = JSON.parse(discovery.stdout);
  const index = new Map();
  for (const [file, phrases] of entries) {
    for (const key of new Set(phrases.map(text => text.trim().toLowerCase()))) {
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(file);
    }
  }
  const result = spawnSync(process.execPath, [script, '--json'], { cwd: root, encoding: 'utf8', timeout: 35000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  const { summary, collisions } = JSON.parse(result.stdout);
  assert.equal(summary.filesDiscovered, entries.length);
  assert.equal(summary.filesWithTriggers, entries.filter(([, phrases]) => phrases.length).length);
  assert.equal(summary.distinctTriggers, index.size);
  const shared = [...index].filter(([, files]) => files.length > 1);
  assert.equal(collisions.length, shared.length);
  assert.deepEqual(new Map(collisions.map(row => [row.trigger, row.files])),
    new Map(shared.map(([key, files]) => [key, files.sort()])));
});

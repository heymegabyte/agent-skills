import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const checks = ['description-sdo', 'rationalization-table', 'skill-length'];
const description = 'Use when planning releases for distributed systems with isolated integration tests';
const header = (name) => '---\nname: ' + name + '\ndescription: ' + description + '\n---\n';

function fixture(t, prefix = 'checks-') {
  const root = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'rules'));
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  for (const file of [...checks.map((name) => 'check-' + name + '.mjs'),
    'lib/skill-advisories.mjs', 'lib/skill_metadata.py', 'lib/advisory_descriptions.py']) {
    const source = new URL('../bin/' + file, import.meta.url);
    copyFileSync(source, join(root, 'bin', file));
  }
  function put(file, data) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), data);
  }
  function run(check, expected = 0, ci = false) {
    const args = ['bin/check-' + check + '.mjs', '--json'];
    if (ci) args.push('--ci');
    const child = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', timeout: 10000 });
    assert.equal(child.status, expected, child.stderr || child.stdout.slice(0, 400));
    const result = JSON.parse(child.stdout);
    assert.equal(result.summary.exit, expected);
    assert.equal(result.summary.count, result.violations.length);
    return result;
  }
  return { root, put, run };
}

test('all checks count each authored skill once even under an encoded root', (t) => {
  const { root, put, run } = fixture(t, 'audit # ');
  for (const dir of ['01-one', 'skills/two', 'three', 'three/skills/four']) {
    put(dir + '/SKILL.md', header(dir.split('/').pop().replace(/^01-/, '')));
  }
  for (const dir of ['.agents/skills', 'node_modules', 'skills/two/node_modules']) {
    put(dir + '/extra/SKILL.md', 'MUST NOT\n'.repeat(300));
  }
  symlinkSync('../01-one', join(root, 'skills/one'));
  for (const check of checks) {
    const result = run(check);
    assert.equal(result.meta.skills, 4);
    assert.deepEqual(result.violations, []);
  }
});

test('folded YAML, Unicode limits, missing descriptions and duplicates', (t) => {
  const { put, run } = fixture(t);
  const exact = description + '🦊'.repeat(1024 - description.length);
  put('01-one/SKILL.md', '---\r\nname: one\r\ndescription: >-\r\n  ' + exact + '\r\n---\r\n');
  put('skills/two/SKILL.md', header('two').replace(description, exact + '🦊'));
  put('skills/three/SKILL.md', '---\nname: three\n---');
  put('skills/four/SKILL.md', '---\nname: four\ndescription: a\ndescription: b\n---');
  const result = run(checks[0]);
  assert.deepEqual(result.violations.map(v => v.kind), ['invalid-frontmatter', 'missing-description', 'description-too-long']);
  assert.deepEqual(run(checks[0], 1, true).violations, result.violations);
});

test('only distinct trigger terms count and the opening phrase ends at a word boundary', (t) => {
  const { put, run } = fixture(t);
  put('01-one/SKILL.md', header('one').replace(description, 'Use whenever API api API api API api API'));
  assert.deepEqual(run(checks[0]).violations.map(v => v.kind), ['no-use-when', 'few-triggers']);
});

test('line budgets count physical lines and only an actual comment exempts them', (t) => {
  const { put, run } = fixture(t);
  put('01-one/SKILL.md', 'line\r\n'.repeat(250));
  put('01-one/ref.md', 'x\n'.repeat(350));
  put('01-one/ok.md', '<!-- length-ok -->\n' + 'x\n'.repeat(351));
  put('skills/two/SKILL.md', 'length-ok\n' + 'x\n'.repeat(250));
  put('skills/two/ref.md', '~~~md\n<!-- length-ok -->\n~~~\n' + 'x\n'.repeat(348));
  assert.deepEqual(run(checks[2]).violations.map(v => [v.file, v.lines]), [
    ['skills/two/ref.md', 351], ['skills/two/SKILL.md', 251],
  ]);
});

test('discipline markers need a real table and a populated list', (t) => {
  const { put, run } = fixture(t);
  const table = '| Excuse | Reality |\n| --- | --- |\n| Late | Pause |\n';
  const flags = '## Red Flags\n\n- Skipping evidence\n';
  put('01-one/SKILL.md', header('one') + 'Never skip evidence\n' + table + flags);
  put('rules/bad.md', 'Hard gate\n## Rationalizations\n| a | b |\n## Red Flags\n');
  put('rules/example.md', 'Never skip review\n~~~\n' + table + flags + '~~~');
  put('rules/table.md', 'MUST NOT skip\n' + table);
  put('rules/list.md', 'MUST NOT skip\n' + flags);
  put('rules/code.md', '~~~\nNever skip\n~~~');
  assert.deepEqual(run(checks[1]).violations.map(v => [v.file, v.kind]), [
    ['rules/bad.md', 'missing-both'], ['rules/example.md', 'missing-both'],
    ['rules/list.md', 'missing-table'], ['rules/table.md', 'missing-red-flags'],
  ]);
});

test('missing entries, external aliases and loops fail without traversing them', (t) => {
  const { root, put, run } = fixture(t);
  put('01-one/SKILL.md', header('one'));
  put('skills/two/README.md', 'incomplete');
  symlinkSync('..', join(root, '01-one/loop'));
  symlinkSync('../../outside', join(root, 'skills/external'));
  for (const check of checks) {
    const report = run(check, 1);
    assert.ok(report.errors.some(e => e.includes('skills/two/SKILL.md')));
    assert.ok(report.errors.some(e => e.includes('skills/external')));
  }
});

test('missing rules and unreadable inputs cannot produce a clean advisory', (t) => {
  const { root, put, run } = fixture(t);
  put('01-one/SKILL.md', header('one'));
  rmSync(join(root, 'rules'), { recursive: true });
  assert.ok(run(checks[1], 1).errors.some(e => e.includes('rules')));
  put('01-one/SKILL.md', Buffer.from([0xff]));
  assert.ok(run(checks[2], 1).errors.some(e => e.includes('01-one/SKILL.md')));
});

test('empty catalogs fail even outside CI', (t) => {
  const { run } = fixture(t);
  for (const check of checks) assert.ok(run(check, 1).errors.length);
});

test('large skill bodies do not fill the metadata process input pipe', (t) => {
  const { put, run } = fixture(t);
  put('01-one/SKILL.md', header('one') + 'body '.repeat(200000));
  assert.deepEqual(run(checks[0], 0, true).violations, []);
});

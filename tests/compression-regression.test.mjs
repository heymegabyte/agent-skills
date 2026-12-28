import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const lines = n => 'a\n'.repeat(n);

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'compression rules '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, 'bin'));
  const script = 'bin/check-compression-regression.mjs';
  copyFileSync(new URL('../' + script, import.meta.url), join(cwd, script));
  const rules = join(cwd, 'rules');
  const write = (name, data) => writeFileSync(join(rules, name + '.md'), data);
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR']) delete env[key];
  const git = (...args) => execFileSync('git', args, { cwd, env });
  const commit = () => {
    git('init', '-q');
    git('add', 'rules');
    git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'base');
  };
  const run = (...args) => {
    const result = spawnSync(process.execPath, [script, '--json', ...args], { cwd, env, encoding: 'utf8' });
    assert.ifError(result.error);
    return { status: result.status, ...JSON.parse(result.stdout) };
  };
  return { rules, write, git, commit, run };
}

test('uses exact ratios, physical lines and literal Git paths', t => {
  const { rules, write, commit, run } = fixture(t);
  mkdirSync(rules);
  const strange = 'α [x]\t\n';
  write(strange, lines(5));
  write('limit', lines(5));
  write('rounded', lines(1004));
  write('empty', '');
  write('large', 'a'.repeat(1100000));
  commit();
  write(strange, lines(7).trimEnd());
  write('limit', 'x\r\n'.repeat(6));
  write('rounded', lines(1205));
  write('empty', 'new');
  write('large', 'x\ry');
  write('untracked', lines(100));
  const { summary, violations, status } = run('--ci');
  assert.equal(status, 1);
  assert.equal(summary.filesWithBaseline, 5);
  assert.equal(summary.filesChecked, 6);
  assert.deepEqual(violations.map(v => [v.file, v.headLines, v.currentLines]), [
    ['rules/large.md', 1, 2],
    ['rules/rounded.md', 1004, 1205],
    ['rules/' + strange + '.md', 5, 7],
  ]);
  assert.equal(run().status, 0);
});

test('examples in prose or fenced code cannot justify unrelated growth', t => {
  const { rules, write, commit, run } = fixture(t);
  mkdirSync(rules);
  const cases = [
    '## Why this grew\nExplanation',
    '<!-- grow-ok --> Explanation',
    'Use <!-- grow-ok --> for exceptions',
    '## Why this grew faster',
    '````md\n```\n## Why this grew\n````',
    '~~~\n<!-- grow-ok -->\n~~~',
  ];
  cases.forEach((_, i) => write(String(i), 'base'));
  commit();
  cases.forEach((value, i) => write(String(i), 'base\n' + value));
  assert.deepEqual(run('--ci').violations.map(v => v.file), [2, 3, 4, 5].map(i => 'rules/' + i + '.md'));
});

test('reports incomplete scans separately from growth and genuinely new files', t => {
  const { rules, write, git, commit, run } = fixture(t);
  const incomplete = () => {
    const result = run('--ci');
    assert.ok(result.summary.error);
    assert.equal(result.status, 2);
  };
  incomplete();
  mkdirSync(rules);
  write('rule', 'one');
  incomplete();
  git('init', '-q');
  incomplete();
  commit();
  write('new', 'two');
  assert.equal(run('--ci').status, 0);
  symlinkSync('rule.md', join(rules, 'alias.md'));
  incomplete();
});

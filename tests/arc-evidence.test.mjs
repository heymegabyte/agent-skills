import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { symlinkSync, mkdtempSync, rmSync, writeFileSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/arc-evidence.mjs', import.meta.url));
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'arc-evidence-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  Object.assign(env, { GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(cwd, 'no-config') });
  const options = { cwd, env, encoding: 'utf8' };
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Test',
        '-c',
        'user.email=test@example.invalid',
        '-c',
        'core.hooksPath=/dev/null',
        ...args,
      ],
      options,
    ).trim();
  const write = (path, data) => writeFileSync(join(cwd, path), data);
  const commit = () => {
    git('add', '--all');
    git('commit', '-qm', 'snapshot');
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q');
  write('old', 'one\ntwo\n');
  write('stable', 'red\n');
  const base = commit();
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], options);
  return { git, base, commit, write, cwd, run };
}

test('fixed commit comparison excludes pending edits and preserves unusual paths', (t) => {
  const { git, base, commit, write, cwd, run } = fixture(t);
  const name = process.platform === 'win32' ? 'new space' : 'new \tline\n雪';
  renameSync(join(cwd, 'old'), join(cwd, name));
  write('stable', 'green\n');
  write('image', Buffer.from([0, 1, 2]));
  const end = commit();
  write('stable', 'uncommitted\nchanges\n');
  write('other', 'untracked');
  const before = git('status', '--porcelain');
  const result = run('--since=' + base);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.start, base);
  assert.equal(report.end, end);
  assert.deepEqual(report.totals, {
    paths: 4,
    added: 2,
    modified: 1,
    deleted: 1,
    typeChanged: 0,
    binary: 1,
    gitlinks: 0,
    insertions: 3,
    deletions: 3,
  });
  assert.equal(report.paths.find((p) => p.path === name).status, 'A');
  assert.equal(report.paths.find((p) => p.path === 'image').insertions, null);
  assert.equal(git('status', '--porcelain'), before);
});
test('empty ranges succeed and gitlink updates are separate from text', (t) => {
  const { git, base, run } = fixture(t);
  const empty = run('--since=HEAD');
  assert.equal(empty.status, 0, empty.stderr);
  assert.deepEqual(JSON.parse(empty.stdout).paths, []);
  git('update-index', '--add', '--cacheinfo', '160000', base, 'module');
  git('update-index', '--chmod=+x', 'stable');
  git('commit', '-qm', 'index changes');
  const output = run('--since=HEAD~1');
  assert.equal(output.status, 0, output.stderr);
  const { totals } = JSON.parse(output.stdout);
  assert.equal(totals.gitlinks, 1);
  assert.equal(totals.insertions, 0);
  assert.equal(totals.modified, 1);
});
test('reject missing, ambiguous and unrelated ranges without emitting a report', (t) => {
  const { git, base, run } = fixture(t);
  const tree = git('rev-parse', 'HEAD^{tree}');
  const unrelated = git('commit-tree', tree, '-m', 'unrelated');
  for (const args of [
    [],
    ['--since='],
    ['--since=--help'],
    ['--since=' + tree],
    ['--since=HEAD~50'],
    ['--since=HEAD..HEAD'],
    ['--since=' + unrelated],
    ['--since=' + base, '--since=HEAD'],
  ]) {
    const result = run(...args);
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /arc evidence:/);
  }
});

test(
  'type changes stay distinct and ambiguous names fail closed',
  { skip: process.platform === 'win32' },
  (t) => {
    const { git, base, commit, cwd, run } = fixture(t);
    rmSync(join(cwd, 'stable'));
    symlinkSync('old', join(cwd, 'stable'));
    commit();
    git('branch', 'shared', base);
    git('tag', 'shared');
    assert.notEqual(run('--since=shared').status, 0);
    const result = run('--since=refs/heads/shared');
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.totals.typeChanged, 1);
    assert.equal(report.paths[0].status, 'T');
  },
);

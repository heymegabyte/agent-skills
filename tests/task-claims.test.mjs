import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/claim-task.sh', import.meta.url));
const claimFile = task => '.agent-tasks/' + createHash('md5').update(task).digest('hex') + '.txt';

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'claim fixture '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const env = {
    PATH: process.env.PATH, HOME: home, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_ALLOW_PROTOCOL: 'file', GIT_TERMINAL_PROMPT: '0', GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.invalid', GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
  };
  const repo = join(home, 'client');
  const remote = join(home, 'remote.git');
  const options = { env, timeout: 15000, encoding: 'utf8' };
  const git = (cwd, ...args) => execFileSync('git', args, { ...options, cwd }).trim();
  git(home, 'init', '--quiet', '--bare', '--initial-branch=main', remote);
  git(home, 'init', '--quiet', '--initial-branch=main', repo);
  git(repo, 'remote', 'add', 'origin', remote);
  writeFileSync(join(repo, 'notes'), 'original');
  git(repo, 'add', 'notes');
  git(repo, 'commit', '-qm', 'fixture');
  git(repo, 'push', '-qu', 'origin', 'main');
  const base = git(repo, 'rev-parse', 'HEAD');
  function run(cwd, ...args) {
    const result = spawnSync('bash', [script, ...args], { ...options, cwd });
    assert.ifError(result.error);
    return result;
  }
  return { repo, remote, home, options, base, git, run };
}

test('claim from a nested directory publishes only the root claim and preserves staged work', t => {
  const { repo, remote, git, run, base } = fixture(t);
  const cwd = join(repo, 'nested');
  mkdirSync(cwd);
  writeFileSync(join(repo, 'notes'), 'staged');
  git(repo, 'add', 'notes');
  writeFileSync(join(repo, 'notes'), 'working');
  const task = 'plan café';
  const lock = claimFile(task);
  const result = run(cwd, task, 'alice');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, lock + '\n');
  assert.equal(git(remote, 'diff', '--name-only', base, 'HEAD'), lock);
  assert.match(git(remote, 'show', 'HEAD:' + lock), /^alice:.*Z:plan café$/);
  assert.equal(git(repo, 'show', ':notes'), 'staged');
  assert.equal(readFileSync(join(repo, 'notes'), 'utf8'), 'working');
  assert.equal(run(repo, task, 'bob').status, 1);
});

test('a file in HEAD is claimed even after a local deletion and an unrelated subject', t => {
  const { repo, git, run } = fixture(t);
  const path = claimFile('one');
  mkdirSync(join(repo, '.agent-tasks'));
  writeFileSync(join(repo, path), 'first owner');
  git(repo, 'add', path);
  git(repo, 'commit', '-qm', 'import assignments');
  git(repo, 'push', '-q');
  rmSync(join(repo, path));
  const original = git(repo, 'status', '--porcelain');
  assert.equal(run(repo, 'one', 'other').status, 1);
  assert.equal(git(repo, 'status', '--porcelain'), original);
});

test('a rejected commit cannot report success or move a branch', t => {
  const { repo, remote, git, run, base } = fixture(t);
  writeFileSync(join(repo, '.git/hooks/pre-commit'), '#!/bin/sh\nexit 1\n', { mode: 0o700 });
  const result = run(repo, 'blocked', 'alice');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(git(repo, 'rev-parse', 'HEAD'), base);
  assert.equal(git(remote, 'rev-parse', 'HEAD'), base);
  assert.equal(git(repo, 'status', '--porcelain'), '');
});

test('push refusal leaves the index and caller edits intact', t => {
  const { repo, remote, git, run, base } = fixture(t);
  writeFileSync(join(remote, 'hooks/pre-receive'), '#!/bin/sh\nexit 1\n', { mode: 0o700 });
  writeFileSync(join(repo, 'notes'), 'staged');
  git(repo, 'add', 'notes');
  const result = run(repo, 'blocked', 'alice');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.doesNotMatch(result.stderr, /claimed by another agent/);
  assert.equal(git(repo, 'show', ':notes'), 'staged');
  assert.equal(git(remote, 'rev-parse', 'HEAD'), base);
});

test('existing untracked claims and directory links are never overwritten', t => {
  const { repo, home, run } = fixture(t);
  const outside = join(home, 'outside');
  mkdirSync(outside);
  symlinkSync(outside, join(repo, '.agent-tasks'));
  assert.equal(run(repo, 'linked', 'alice').status, 1);
  assert.deepEqual(readdirSync(outside), []);
  rmSync(join(repo, '.agent-tasks'));
  mkdirSync(join(repo, '.agent-tasks'));
  const path = join(repo, claimFile('mine'));
  writeFileSync(path, 'owner');
  assert.equal(run(repo, 'mine', 'bob').status, 1);
  assert.equal(readFileSync(path, 'utf8'), 'owner');
});

test('invalid records and unpublished local history fail before mutation', t => {
  const { repo, remote, run, git, base } = fixture(t);
  for (const args of [['bad\nrecord'], ['ok', 'bad:owner'], ['   '], ['one', 'two', 'three']]) {
    assert.equal(run(repo, ...args).status, 2);
  }
  git(repo, 'commit', '--allow-empty', '-qm', 'local only');
  const head = git(repo, 'rev-parse', 'HEAD');
  assert.equal(run(repo, 'unpublished', 'alice').status, 1);
  assert.equal(git(repo, 'rev-parse', 'HEAD'), head);
  assert.equal(git(remote, 'rev-parse', 'HEAD'), base);
  assert.equal(git(repo, 'status', '--porcelain'), '');
});

test('only one independent clone wins a concurrent task claim', async t => {
  const { home, repo, remote, git, options } = fixture(t);
  const other = join(home, 'other');
  git(home, 'clone', '--quiet', remote, other);
  const results = await Promise.all([repo, other].map((cwd, i) => new Promise((resolve, reject) => {
    const child = spawn('bash', [script, 'race', 'agent-' + i], { ...options, cwd, stdio: 'ignore' });
    child.once('error', reject);
    child.once('exit', resolve);
  })));
  assert.deepEqual([...results].sort(), [0, 1]);
  assert.ok(git(remote, 'show', 'HEAD:' + claimFile('race')).startsWith('agent-' + results.indexOf(0) + ':'));
});

test('ignored lock files are never stranded after an add failure', t => {
  const { repo, run, git, base } = fixture(t);
  writeFileSync(join(repo, '.gitignore'), '.agent-tasks/\n');
  assert.equal(run(repo, 'ignored', 'alice').status, 1);
  assert.throws(() => readFileSync(join(repo, claimFile('ignored'))), { code: 'ENOENT' });
  assert.equal(git(repo, 'rev-parse', 'HEAD'), base);
});

test('project modules cannot shadow the portable filename helper', t => {
  const { repo, run } = fixture(t);
  writeFileSync(join(repo, 'hashlib.py'), 'raise RuntimeError("fixture imported")\n');
  const result = run(repo, '-n', 'alice');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, claimFile('-n') + '\n');
});

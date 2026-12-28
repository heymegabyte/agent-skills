import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { withRepositoryWorktreeCapacity } from '../bin/repository-worktree-budget.ts';

const script = fileURLToPath(new URL('../bin/worktree-pool.sh', import.meta.url));

test('bounds the whole repository and preserves active, dirty, and unpublished worktrees', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'worktree-pool-')));
  try {
    const git = (cwd: string, ...args: string[]) =>
      execFileSync('git', ['-C', cwd, ...args], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    const pool = (...args: string[]) =>
      spawnSync('bash', [script, ...args], {
        cwd: root,
        env: { ...process.env, AGENT_SKILLS_MAX_LINKED_WORKTREES: '3' },
        encoding: 'utf8',
      });
    git(root, 'init', '-q');
    git(root, 'config', 'user.name', 'Test');
    git(root, 'config', 'user.email', 'test@example.invalid');
    writeFileSync(join(root, 'base.txt'), 'published\n');
    git(root, 'add', 'base.txt');
    git(root, 'commit', '-qm', 'published fixture');
    git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    const external = join(root, 'external');
    git(root, 'worktree', 'add', '--detach', external);

    const bounded = pool('init', '3');
    assert.equal(bounded.status, 1);
    assert.match(bounded.stderr, /budget reached/);
    assert.match(pool('status').stdout, /3 \/ 3/);

    const allocationLock = join(root, '.git', 'agent-worktree-allocation.lock');
    mkdirSync(allocationLock);
    assert.match(pool('init', '3').stderr, /Another allocator/);
    assert.throws(
      () =>
        withRepositoryWorktreeCapacity(root, () => {
          assert.fail('An existing lock must prevent allocation');
        }),
      /Another allocator/,
    );
    rmSync(allocationLock, { recursive: true });

    const acquired = pool('acquire', 'test owner');
    assert.equal(acquired.status, 0, acquired.stderr);
    const leased = acquired.stdout.trim();
    const idle = join(root, '.claude', 'worktrees', 'pool-2');
    assert.equal(pool('cleanup').status, 0);
    assert.ok(existsSync(external));
    assert.ok(existsSync(leased));
    assert.ok(!existsSync(idle));

    const local = join(leased, 'local.txt');
    writeFileSync(local, 'unpublished work\n');
    assert.equal(pool('release', leased).status, 1);
    assert.match(pool('status').stdout, /in-use test owner/);
    assert.equal(readFileSync(local, 'utf8'), 'unpublished work\n');

    git(leased, 'add', 'local.txt');
    git(leased, 'commit', '-qm', 'unpublished fixture');
    const unpublished = git(leased, 'rev-parse', 'HEAD').trim();
    assert.equal(pool('release', leased).status, 1);
    assert.equal(git(leased, 'rev-parse', 'HEAD').trim(), unpublished);

    git(root, 'update-ref', 'refs/remotes/origin/main', unpublished);
    assert.equal(pool('release', leased).status, 0);
    assert.equal(pool('cleanup').status, 0);
    assert.ok(!existsSync(leased));
    assert.ok(existsSync(external));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

function fixture(t: test.TestContext) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'pool fixture ')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const env = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    AGENT_SKILLS_MAX_LINKED_WORKTREES: '4',
  };
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-C', cwd, ...args], {
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  const pool = (...args: string[]) =>
    spawnSync('bash', [script, ...args], { cwd: root, encoding: 'utf8', env });
  git(root, 'init', '-q');
  git(root, 'config', 'user.name', 'Fixture');
  git(root, 'config', 'user.email', 'test@example.invalid');
  writeFileSync(join(root, 'base.txt'), 'base\n');
  git(root, 'add', 'base.txt');
  git(root, 'commit', '-qm', 'base');
  git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  const slot = join(root, '.claude', 'worktrees', 'pool-1');
  const state = join(root, '.claude', '.worktree-pool');
  return { root, git, pool, slot, state };
}

test('replacement at the same path and branch is neither leased nor removed', (t) => {
  const { root, git, pool, slot } = fixture(t);
  assert.equal(pool('init', '1').status, 0);
  const branch = git(slot, 'branch', '--show-current');
  git(root, 'worktree', 'remove', slot);
  git(root, 'worktree', 'add', slot, branch);
  assert.equal(pool('cleanup').status, 0);
  assert.ok(existsSync(slot));
  assert.equal(pool('acquire').status, 1);
  assert.equal(git(slot, 'branch', '--show-current'), branch);
});

test('preserves locked slots, changed branches and index-hidden edits', (t) => {
  const { root, git, pool, slot } = fixture(t);
  assert.equal(pool('init', '1').status, 0);
  git(root, 'worktree', 'lock', slot);
  assert.equal(pool('acquire').status, 1);
  git(root, 'worktree', 'unlock', slot);
  const branch = git(slot, 'branch', '--show-current');
  git(slot, 'switch', '-qc', 'unrelated');
  assert.equal(pool('acquire').status, 1);
  git(slot, 'switch', '-q', branch);
  git(slot, 'update-index', '--assume-unchanged', 'base.txt');
  writeFileSync(join(slot, 'base.txt'), 'local\n');
  assert.equal(pool('cleanup').status, 0);
  assert.equal(readFileSync(join(slot, 'base.txt'), 'utf8'), 'local\n');
  assert.equal(pool('acquire').status, 1);
});

test('malformed metadata and linked storage stop allocation before Git writes', (t) => {
  const { root, git, pool, state, slot } = fixture(t);
  mkdirSync(join(root, '.claude'));
  const before = git(root, 'worktree', 'list', '--porcelain');
  writeFileSync(state, JSON.stringify({ 'pool-1': { status: 'free', path: 'unrelated' } }));
  assert.equal(pool('init', '1').status, 1);
  assert.equal(git(root, 'worktree', 'list', '--porcelain'), before);
  rmSync(state);
  const target = join(root, 'other');
  mkdirSync(target);
  symlinkSync(target, join(root, '.claude', 'worktrees'));
  assert.equal(pool('init', '1').status, 1);
  assert.ok(!existsSync(slot));
});

test('legacy entries stay untouched and temporary writes cannot follow an existing link', (t) => {
  const { root, pool, state, slot } = fixture(t);
  mkdirSync(join(root, '.claude'));
  const sentinel = join(root, 'sentinel');
  writeFileSync(sentinel, 'preserve');
  symlinkSync(sentinel, state + '.pending');
  assert.equal(pool('init', '1').status, 0);
  assert.equal(readFileSync(sentinel, 'utf8'), 'preserve');
  writeFileSync(
    state,
    JSON.stringify({ 'pool-1': { status: 'free', path: '.claude/worktrees/pool-1' } }),
  );
  assert.equal(pool('acquire').status, 1);
  assert.equal(pool('cleanup').status, 0);
  assert.ok(existsSync(slot));
});

test('linked invocation shares the primary pool and preserves nested checkouts', (t) => {
  const { root, git, pool, slot } = fixture(t);
  const linked = join(root, 'external');
  git(root, 'worktree', 'add', '--detach', linked);
  const init = spawnSync('bash', [script, 'init', '1'], {
    cwd: linked,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_CONFIG_NOSYSTEM: '1',
      AGENT_SKILLS_MAX_LINKED_WORKTREES: '2',
    },
  });
  assert.equal(init.status, 0, init.stderr);
  assert.ok(existsSync(slot));
  assert.ok(!existsSync(join(linked, '.claude')));
  const nested = join(slot, 'nested');
  git(root, 'worktree', 'add', '--detach', nested);
  assert.equal(pool('cleanup').status, 0);
  assert.ok(existsSync(join(nested, 'base.txt')));
  assert.equal(pool('acquire').status, 1);
});

test('idle budget, state lock and symlink state all fail closed', (t) => {
  const { root, git, pool, state } = fixture(t);
  const init = pool('init', '3');
  assert.equal(init.status, 1);
  assert.match(init.stderr, /Idle pool budget/);
  assert.equal(pool('status').stdout.match(/: free/g)?.length, 2);
  mkdirSync(state + '.lock');
  assert.equal(pool('acquire').status, 1);
  rmSync(state + '.lock', { recursive: true });
  const saved = readFileSync(state, 'utf8');
  const metadata = join(root, 'foreign.json');
  writeFileSync(metadata, saved);
  rmSync(state);
  symlinkSync(metadata, state);
  const before = git(root, 'worktree', 'list', '--porcelain');
  assert.equal(pool('cleanup').status, 1);
  assert.equal(readFileSync(metadata, 'utf8'), saved);
  assert.equal(git(root, 'worktree', 'list', '--porcelain'), before);
});

test('ignored files and missing administrative marker block release', (t) => {
  const { root, git, pool, slot } = fixture(t);
  assert.equal(pool('init', '1').status, 0);
  assert.equal(pool('acquire', 'owner').status, 0);
  writeFileSync(join(root, '.git', 'info', 'exclude'), 'local.cache\n');
  writeFileSync(join(slot, 'local.cache'), 'private local state');
  assert.equal(pool('release', slot).status, 1);
  rmSync(join(slot, 'local.cache'));
  const admin = git(slot, 'rev-parse', '--absolute-git-dir');
  rmSync(join(admin, 'agent-skills-pool-id'));
  assert.equal(pool('release', slot).status, 1);
  assert.match(pool('status').stdout, /in-use owner/);
  assert.equal(pool('cleanup').status, 0);
  assert.ok(existsSync(slot));
});

test('cleanup from inside an idle slot cannot delete the caller', (t) => {
  const { pool, slot } = fixture(t);
  assert.equal(pool('init', '1').status, 0);
  const result = spawnSync('bash', [script, 'cleanup'], { cwd: slot, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(join(slot, 'base.txt')));
});

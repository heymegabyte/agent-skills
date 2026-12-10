import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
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
      execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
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
    assert.throws(() => withRepositoryWorktreeCapacity(root, () => {
      assert.fail('An existing lock must prevent allocation');
    }), /Another allocator/);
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

import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

import { executeTestedTreePush, recordGitIntegration, affectedChecks, observeRemoteAndCi, planTestedTreePush, prepareReconciliationWorktree, prepareWorkerBundleWorktree, pushTestedTree, replayTaskCommits } from '../bin/git-reconciliation.ts';

function git(cwd: string, args: string[]): string {
  const result = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout.trim();
}

function commitFile(repo: string, path: string, content: string, message: string): string {
  writeFileSync(join(repo, path), content);
  git(repo, ['add', path]);
  git(repo, ['commit', '-m', message]);
  return git(repo, ['rev-parse', 'HEAD']);
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'git-reconcile-'));
  const remote = join(root, 'remote.git');
  const seed = join(root, 'seed');
  const edit = join(root, 'edit');
  const competitor = join(root, 'competitor');
  git(root, ['init', '--bare', '--initial-branch=main', remote]);
  git(root, ['init', '--initial-branch=main', seed]);
  for (const repo of [seed]) { git(repo, ['config', 'user.name', 'Fixture']); git(repo, ['config', 'user.email', 'fixture@example.invalid']); }
  commitFile(seed, 'shared.txt', 'base\n', 'base');
  git(seed, ['remote', 'add', 'origin', remote]); git(seed, ['push', '-u', 'origin', 'main']);
  git(root, ['clone', remote, edit]); git(root, ['clone', remote, competitor]);
  for (const repo of [edit, competitor]) { git(repo, ['config', 'user.name', 'Fixture']); git(repo, ['config', 'user.email', 'fixture@example.invalid']); }
  return { root, remote, edit, competitor };
}

test('divergent remote main reconciles in a clean worktree while dirty edit checkout is preserved', (t) => {
  const state = fixture();
  t.after(() => rmSync(state.root, { recursive: true, force: true }));
  const taskCommit = commitFile(state.edit, 'task.txt', 'task patch\n', 'task patch');
  writeFileSync(join(state.edit, 'user-notes.txt'), 'unrelated dirty work\n');
  writeFileSync(join(state.edit, 'shared.txt'), 'base\nlocal uncommitted note\n');
  const dirtyBefore = git(state.edit, ['status', '--porcelain=v1']);
  commitFile(state.competitor, 'remote.txt', 'remote advance\n', 'remote advance');
  git(state.competitor, ['push', 'origin', 'main']);

  const worktree = join(state.root, 'integration');
  const prepared = prepareReconciliationWorktree({ editCheckout: state.edit, worktree });
  const replayed = replayTaskCommits({ editCheckout: state.edit, worktree, baseCommit: prepared.baseCommit, taskCommits: [taskCommit] });
  assert.ok(replayed.receipt, replayed.blocker?.summary);
  assert.deepEqual(replayed.receipt!.changedPaths, ['task.txt']);
  assert.equal(git(state.edit, ['status', '--porcelain=v1']), dirtyBefore);

  const pushInput = { repository: 'fixture/repo', worktree, expectedRemoteBefore: prepared.baseCommit, testedCommit: replayed.receipt!.integratedCommit };
  const plan = planTestedTreePush(pushInput).plan!;
  assert.deepEqual(plan.args, ['push', '--no-follow-tags', '--', 'origin', `${pushInput.testedCommit}:refs/heads/main`]);
  assert.ok(plan.args.every((arg) => !arg.includes('force')));
  const pushed = pushTestedTree(pushInput);
  assert.ok(pushed.pushed, pushed.blocker?.summary);
  assert.equal(pushed.pushed!.remoteAfter, replayed.receipt!.integratedCommit);
  assert.equal(git(state.edit, ['status', '--porcelain=v1']), dirtyBefore);
  assert.equal(readFileSync(join(state.edit, 'user-notes.txt'), 'utf8'), 'unrelated dirty work\n');
});

test('competing remote write blocks normal push with an exact resumable action', (t) => {
  const state = fixture();
  t.after(() => rmSync(state.root, { recursive: true, force: true }));
  const taskCommit = commitFile(state.edit, 'task.txt', 'task patch\n', 'task patch');
  writeFileSync(join(state.edit, 'user-notes.txt'), 'preserve me\n');
  const dirtyBefore = git(state.edit, ['status', '--porcelain=v1']);
  const worktree = join(state.root, 'integration');
  const prepared = prepareReconciliationWorktree({ editCheckout: state.edit, worktree });
  const replayed = replayTaskCommits({ editCheckout: state.edit, worktree, baseCommit: prepared.baseCommit, taskCommits: [taskCommit] }).receipt!;
  const competingSha = commitFile(state.competitor, 'remote.txt', 'competing write\n', 'competing write');
  git(state.competitor, ['push', 'origin', 'main']);
  const result = pushTestedTree({ repository: 'fixture/repo', worktree, expectedRemoteBefore: prepared.baseCommit, testedCommit: replayed.integratedCommit });
  assert.equal(result.blocker?.code, 'remote-main-advanced');
  assert.equal(result.blocker?.observed, competingSha);
  assert.match(result.blocker!.nextAction, /new clean reconciliation worktree/);
  assert.equal(git(state.edit, ['status', '--porcelain=v1']), dirtyBefore);
});

test('task patch conflict reports only unresolved paths and aborts cherry-pick', (t) => {
  const state = fixture();
  t.after(() => rmSync(state.root, { recursive: true, force: true }));
  const first = commitFile(state.edit, 'first.txt', 'first', 'applies cleanly');
  const taskCommit = commitFile(state.edit, 'shared.txt', 'task version\n', 'task conflict');
  commitFile(state.competitor, 'shared.txt', 'remote version\n', 'remote conflict');
  git(state.competitor, ['push', 'origin', 'main']);
  const worktree = join(state.root, 'integration');
  const prepared = prepareReconciliationWorktree({ editCheckout: state.edit, worktree });
  const result = replayTaskCommits({ editCheckout: state.edit, worktree, baseCommit: prepared.baseCommit, taskCommits: [first, taskCommit] });
  assert.equal(git(worktree, ['rev-parse', 'HEAD']), prepared.baseCommit);
  assert.equal(existsSync(join(worktree, 'first.txt')), false);
  assert.equal(result.blocker?.code, 'task-patch-conflict');
  assert.deepEqual(result.blocker?.conflictedPaths, ['shared.txt']);
  assert.equal(git(worktree, ['status', '--porcelain=v1']), '');
});

test('affected paths invalidate narrow required checks', () => {
  assert.deepEqual(affectedChecks(['schemas/run.json', 'pnpm-lock.yaml', '.github/workflows/publish.yml', 'policies/core.md', '.changeset/next.md']), [
    'dependency-install-and-build', 'instruction-policy-drift', 'release-validation', 'schema-validation', 'task-focused-tests', 'workflow-syntax-and-actionlint',
  ]);
});

test('remote and CI observation close only the exact tested commit', (t) => {
  const state = fixture();
  t.after(() => rmSync(state.root, { recursive: true, force: true }));
  const testedCommit = git(state.edit, ['rev-parse', 'HEAD']);
  const success = observeRemoteAndCi({ repository: 'fixture/repo', checkout: state.edit, testedCommit, ci: { status: 'success', commit: testedCommit, url: 'fixture://ci/success' } });
  assert.equal(success.delivered, true);
  for (const commit of [undefined, 'a'.repeat(40)]) {
    const stale = observeRemoteAndCi({ repository: 'fixture/repo', checkout: state.edit, testedCommit, ci: { status: 'success', commit } });
    assert.equal(stale.delivered, false);
    assert.equal(stale.blocker?.code, 'ci-not-green');
  }
  const pending = observeRemoteAndCi({ repository: 'fixture/repo', checkout: state.edit, testedCommit, ci: { status: 'pending', url: 'fixture://ci/pending' } });
  assert.equal(pending.delivered, false);
  assert.equal(pending.blocker?.code, 'ci-not-green');
});


test('isolated worker bundle is reconciled only inside owned paths without changing the edit checkout', (t) => {
  const state = fixture();
  const worktree = join(state.root, 'bundle-integration');
  t.after(() => {
    if (existsSync(worktree)) git(state.edit, ['worktree', 'remove', worktree]);
    rmSync(state.root, { recursive: true, force: true });
  });
  const base = git(state.edit, ['rev-parse', 'HEAD']);
  const head = commitFile(state.competitor, 'task.txt', 'bundle edit\n', 'worker commit');
  const bundle = join(state.root, 'worker.bundle');
  git(state.competitor, ['bundle', 'create', bundle, 'HEAD', '^' + base]);
  writeFileSync(join(state.edit, 'local.txt'), 'preserved work\n');
  const dirty = git(state.edit, ['status', '--porcelain=v1']);
  const input = { editCheckout: state.edit, worktree, baseCommit: base, bundle };
  assert.throws(() => prepareWorkerBundleWorktree({ ...input, ownedPaths: ['unrelated.txt'] }), /outside task ownership/);
  assert.equal(existsSync(worktree), false);
  const receipt = prepareWorkerBundleWorktree({ ...input, ownedPaths: ['task.txt'] });
  assert.equal(receipt.integratedCommit, head);
  assert.deepEqual(receipt.replayedCommits, [head]);
  assert.deepEqual(receipt.changedPaths, ['task.txt']);
  assert.equal(readFileSync(join(worktree, 'task.txt'), 'utf8'), 'bundle edit\n');
  assert.equal(git(state.edit, ['rev-parse', 'HEAD']), base);
  assert.equal(git(state.edit, ['status', '--porcelain=v1']), dirty);
  assert.equal(git(state.edit, ['ls-remote', 'origin', 'refs/heads/main']).split(/\s+/)[0], base);
  assert.equal(planTestedTreePush({ repository: 'fixture/repo', worktree,
    expectedRemoteBefore: base, testedCommit: head }).plan?.testedCommit, head);
});

test('planned delivery cannot publish a different checkout or altered argument list', (t) => {
  const { root, edit, remote } = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const base = git(edit, ['rev-parse', 'HEAD']);
  const head = commitFile(edit, 'tested', 'tested', 'tested');
  const input = { repository: 'fixture/repo', worktree: edit, expectedRemoteBefore: base, testedCommit: head };
  const plan = planTestedTreePush(input).plan!;
  const current = () => git(remote, ['rev-parse', 'refs/heads/main']);
  commitFile(edit, 'later', 'untested', 'later');
  const result = executeTestedTreePush(plan);
  assert.equal(current(), base);
  assert.equal(result.blocker?.code, 'tested-tree-mismatch');
  git(edit, ['checkout', '--detach', head]);
  writeFileSync(join(edit, 'dirty'), 'unverified');
  assert.equal(executeTestedTreePush(plan).blocker?.code, 'worktree-not-clean');
  rmSync(join(edit, 'dirty'));
  for (const args of [['status'], [...plan.args, '--tags'], [], ['push', '-f']]) {
    assert.equal(executeTestedTreePush({ ...plan, args }).blocker?.code, 'invalid-input');
  }
  assert.equal(current(), base);
  assert.equal(planTestedTreePush({ ...input, branch: '*' }).blocker?.code, 'invalid-input');
  assert.equal(planTestedTreePush({ ...input, remote: '--all' }).blocker?.code, 'invalid-input');
  const alternate = join(root, 'other.git');
  git(root, ['clone', '--bare', remote, alternate]);
  git(edit, ['remote', 'set-url', 'origin', alternate]);
  assert.equal(executeTestedTreePush(plan).blocker?.code, 'invalid-input');
  assert.equal(git(alternate, ['rev-parse', 'HEAD']), base);
  git(edit, ['remote', 'set-url', 'origin', remote]);
  git(edit, ['push', 'origin', 'HEAD:main']);
  assert.equal(executeTestedTreePush(plan).blocker?.code, 'remote-main-advanced');
});

test('reject malformed Git evidence even when all three fields agree', () => {
  for (const id of ['', 'abcdef', '0'.repeat(40), 'z'.repeat(40)]) {
    assert.equal(recordGitIntegration({ testedTree: id, localCommit: id, remoteCommit: id }).complete, false);
  }
  const id = '1'.repeat(40);
  assert.equal(recordGitIntegration({ testedTree: id, localCommit: id, remoteCommit: id }).complete, true);
});

test('invalid replay batches leave HEAD unchanged and renamed paths invalidate both check sets', (t) => {
  const { root, edit, competitor } = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const baseCommit = git(edit, ['rev-parse', 'HEAD']);
  const task = commitFile(competitor, 'new.txt', 'test', 'new');
  git(edit, ['fetch', competitor, 'main']);
  const input = { editCheckout: edit, worktree: edit, baseCommit };
  assert.equal(replayTaskCommits({ ...input, taskCommits: [task, 'bad'] }).blocker?.code, 'invalid-input');
  assert.equal(git(edit, ['rev-parse', 'HEAD']), baseCommit);
  assert.equal(replayTaskCommits({ ...input, baseCommit: task, taskCommits: [task] }).blocker?.code, 'invalid-input');
  git(competitor, ['mv', 'shared.txt', 'renamed\nline.txt']);
  git(competitor, ['commit', '-m', 'move']);
  git(edit, ['fetch', competitor, 'main']);
  const renamed = git(competitor, ['rev-parse', 'HEAD']);
  const receipt = replayTaskCommits({ ...input, taskCommits: [task, renamed] }).receipt!;
  assert.deepEqual(receipt.changedPaths, ['new.txt', 'renamed\nline.txt', 'shared.txt']);
});

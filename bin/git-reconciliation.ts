import { createHash } from 'node:crypto';
import { withRepositoryWorktreeCapacity } from './repository-worktree-budget.ts';
import { existsSync, lstatSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

export interface GitBlocker {
  code: 'invalid-input' | 'worktree-not-clean' | 'task-patch-conflict' | 'remote-main-advanced' | 'tested-tree-mismatch' | 'push-rejected' | 'remote-observation-mismatch' | 'ci-not-green';
  summary: string;
  repository: string;
  worktree?: string;
  expected?: string;
  observed?: string;
  conflictedPaths?: string[];
  nextAction: string;
}

export interface ReconciliationReceipt {
  worktree: string;
  baseCommit: string;
  replayedCommits: string[];
  integratedCommit: string;
  changedPaths: string[];
  invalidatedChecks: string[];
}

function git(cwd: string, args: string[], allowFailure = false, exact = false) {
  const result = spawnSync('git', ['-C', cwd, ...args]);
  const stdout = result.stdout?.toString('utf8') ?? '';
  const stderr = result.stderr?.toString('utf8') ?? '';
  if (!allowFailure && result.status !== 0) throw new Error((stderr || stdout).trim() || `git ${args.join(' ')} failed`);
  if (exact && !result.stdout?.equals(Buffer.from(stdout))) throw new Error('Git paths must use valid UTF-8');
  return { status: result.status ?? 1, stdout: exact ? stdout : stdout.trim(), stderr: stderr.trim() };
}

function fullCommit(value: unknown): value is string {
  return typeof value === 'string' && /^(?!0+$)[0-9a-f]{40}$/.test(value);
}

function validTarget(checkout: string, remote: string, branch: string): boolean {
  return typeof remote === 'string' && /^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(remote)
    && typeof branch === 'string' && !branch.startsWith('-') && !branch.includes('\0')
    && git(checkout, ['check-ref-format', 'refs/heads/' + branch], true).status === 0
    && git(checkout, ['remote']).stdout.split('\n').includes(remote);
}

function remoteSha(checkout: string, remote: string, branch: string): string {
  if (!validTarget(checkout, remote, branch)) throw new Error('Invalid remote or branch');
  const ref = 'refs/heads/' + branch;
  const rows = git(checkout, ['ls-remote', '--heads', '--', remote, ref]).stdout.split('\n');
  const matches = rows.filter((row) => row.split('\t')[1] === ref);
  const sha = matches[0]?.split('\t')[0];
  if (matches.length !== 1 || !fullCommit(sha)) throw new Error('Missing exact remote branch observation');
  return sha;
}

export function affectedChecks(paths: string[]): string[] {
  const checks = new Set<string>(['task-focused-tests']);
  for (const path of paths) {
    if (path.startsWith('schemas/')) checks.add('schema-validation');
    if (/(^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?)$/.test(path)) checks.add('dependency-install-and-build');
    if (path.startsWith('.github/workflows/')) checks.add('workflow-syntax-and-actionlint');
    if (path.startsWith('bin/') || path.startsWith('tests/')) checks.add('runtime-unit-tests');
    if (/^(?:AGENTS|CLAUDE|CODEX|GEMINI)\.md$/.test(path) || path.startsWith('policies/')) checks.add('instruction-policy-drift');
    if (path.startsWith('.changeset/') || path.startsWith('releases/')) checks.add('release-validation');
  }
  return [...checks].sort();
}

export function prepareReconciliationWorktree(input: { editCheckout: string; worktree: string; remote?: string; branch?: string }): { worktree: string; baseCommit: string; editStatus: string } {
  const editCheckout = resolve(input.editCheckout);
  const worktree = resolve(input.worktree);
  const remote = input.remote ?? 'origin';
  const branch = input.branch ?? 'main';
  if (!existsSync(editCheckout) || existsSync(worktree)) throw new Error('reconciliation requires an existing edit checkout and an absent worktree path');
  const editStatus = git(editCheckout, ['status', '--porcelain=v1']).stdout;
  const baseCommit = remoteSha(editCheckout, remote, branch);
  git(editCheckout, ['fetch', '--no-tags', '--', remote, 'refs/heads/' + branch]);
  if (git(editCheckout, ['rev-parse', '--verify', 'FETCH_HEAD^{commit}']).stdout !== baseCommit) {
    throw new Error('Remote changed during reconciliation fetch');
  }
  withRepositoryWorktreeCapacity(editCheckout, () => git(editCheckout, ['worktree', 'add', '--detach', worktree, baseCommit]));
  if (git(worktree, ['status', '--porcelain=v1']).stdout) throw new Error('new reconciliation worktree is not clean');
  return { worktree, baseCommit, editStatus };
}

export function replayTaskCommits(input: { editCheckout: string; worktree: string; baseCommit: string; taskCommits: string[] }): { receipt?: ReconciliationReceipt; blocker?: GitBlocker } {
  const beforeStatus = git(input.worktree, ['status', '--porcelain=v1']).stdout;
  if (beforeStatus) return { blocker: { code: 'worktree-not-clean', summary: 'Reconciliation worktree contains unexpected changes.', repository: input.editCheckout, worktree: input.worktree, observed: beforeStatus, nextAction: 'Preserve and classify the worktree changes before replay.' } };
  const commits = input.taskCommits;
  if (!fullCommit(input.baseCommit) || git(input.worktree, ['rev-parse', 'HEAD']).stdout !== input.baseCommit
    || !Array.isArray(commits) || !commits.length || new Set(commits).size !== commits.length
    || [...commits].some((id) => !fullCommit(id) || git(input.worktree, ['cat-file', '-t', id], true).stdout !== 'commit')) {
    return { blocker: { code: 'invalid-input', summary: 'Invalid replay base or task commit list.', repository: input.editCheckout, worktree: input.worktree, nextAction: 'Verify the base and ordered local task commit IDs.' } };
  }
  for (const marker of ['CHERRY_PICK_HEAD', 'REVERT_HEAD', 'MERGE_HEAD', 'sequencer', 'rebase-merge', 'rebase-apply']) {
    if (existsSync(resolve(input.worktree, git(input.worktree, ['rev-parse', '--git-path', marker]).stdout))) {
      throw new Error('Resolve existing Git operation before replay');
    }
  }
  const replay = git(input.worktree, ['cherry-pick', ...commits], true);
  if (replay.status !== 0) {
    const conflictedPaths = git(input.worktree, ['diff', '--name-only', '--diff-filter=U', '-z'], false, true).stdout.split('\0').slice(0, -1);
    git(input.worktree, ['cherry-pick', '--abort'], true);
    if (git(input.worktree, ['rev-parse', 'HEAD']).stdout !== input.baseCommit || git(input.worktree, ['status', '--porcelain=v1']).stdout) {
      throw new Error('Replay recovery incomplete. Preserve and inspect the worktree.');
    }
    return { blocker: { code: 'task-patch-conflict', summary: 'Task replay failed against the reconciliation base.', repository: input.editCheckout, worktree: input.worktree, conflictedPaths, nextAction: 'Inspect the task commits and resolve conflicts against the current base.' } };
  }
  const integratedCommit = git(input.worktree, ['rev-parse', 'HEAD']).stdout;
  const changedPaths = git(input.worktree, ['diff', '--no-renames', '--name-only', '-z', input.baseCommit, integratedCommit, '--'], false, true).stdout.split('\0').slice(0, -1);
  return { receipt: { worktree: input.worktree, baseCommit: input.baseCommit, replayedCommits: [...input.taskCommits], integratedCommit, changedPaths, invalidatedChecks: affectedChecks(changedPaths) } };
}

export function prepareWorkerBundleWorktree(input: {
  editCheckout: string; worktree: string; baseCommit: string; bundle: string; ownedPaths: readonly string[];
}): ReconciliationReceipt {
  const worktree = resolve(input.worktree);
  const bundle = resolve(input.bundle);
  const sha = /^[0-9a-f]{40}$/;
  if (existsSync(worktree) || !sha.test(input.baseCommit) || !lstatSync(bundle).isFile()
    || !input.ownedPaths.length) throw new Error('Invalid isolated worker bundle input');
  const source = (args: string[], exact = false) => git(input.editCheckout, ['--no-replace-objects', ...args], false, exact).stdout;
  if (source(['rev-parse', '--verify', 'HEAD']) !== input.baseCommit) {
    throw new Error('Worker worktree base moved before bundle reconciliation');
  }
  source(['bundle', 'verify', bundle]);
  const [head, ref, extra] = source(['bundle', 'list-heads', bundle]).split(/\s+/);
  if (!sha.test(head) || ref !== 'HEAD' || extra !== undefined || head === input.baseCommit) {
    throw new Error('Worker bundle must advertise exactly one changed HEAD');
  }
  source(['-c', 'fetch.fsckObjects=true', 'fetch', '--no-tags', '--no-write-fetch-head', '--no-auto-maintenance', bundle, 'HEAD']);
  source(['merge-base', '--is-ancestor', input.baseCommit, head]);
  const history = source(['rev-list', '--reverse', '--parents', `${input.baseCommit}..${head}`]).split('\n');
  const replayedCommits: string[] = [];
  const changed = new Set<string>();
  let parent = input.baseCommit;
  for (const entry of history) {
    const [commit, ancestor, extraParent] = entry.split(' ');
    if (!sha.test(commit) || ancestor !== parent || extraParent !== undefined) {
      throw new Error('Worker bundle history must be linear from the coordinator base');
    }
    const paths = source(['diff', '--no-renames', '--name-only', '-z', ancestor, commit, '--'], true).split('\0').slice(0, -1);
    for (const path of paths) {
      if (!input.ownedPaths.some((owned) => path === owned || path.startsWith(owned + '/'))) {
        throw new Error('Worker bundle contains changes outside task ownership');
      }
      changed.add(path);
    }
    replayedCommits.push(commit);
    parent = commit;
  }
  if (parent !== head) throw new Error('Worker bundle history did not settle on its advertised HEAD');
  withRepositoryWorktreeCapacity(input.editCheckout, () => source(['worktree', 'add', '--detach', worktree, head]));
  if (git(worktree, ['status', '--porcelain=v1']).stdout) throw new Error('Worker bundle checkout is not clean');
  const changedPaths = [...changed].sort();
  return { worktree, baseCommit: input.baseCommit, replayedCommits, integratedCommit: head,
    changedPaths, invalidatedChecks: affectedChecks(changedPaths) };
}

export interface NormalPushPlan { targetDigest: string; repository: string; worktree: string; remote: string; branch: string; remoteBefore: string; testedCommit: string; args: string[] }

export function planTestedTreePush(input: { repository: string; worktree: string; remote?: string; branch?: string; expectedRemoteBefore: string; testedCommit: string }): { plan?: NormalPushPlan; blocker?: GitBlocker } {
  const remote = input.remote ?? 'origin';
  const branch = input.branch ?? 'main';
  const invalid = { code: 'invalid-input' as const, summary: 'Invalid push target or commit identity.', repository: input.repository, worktree: input.worktree, nextAction: 'Verify one configured remote destination, branch and full commit IDs.' };
  if (!fullCommit(input.testedCommit) || !fullCommit(input.expectedRemoteBefore) || !validTarget(input.worktree, remote, branch)) return { blocker: invalid };
  const target = git(input.worktree, ['remote', 'get-url', '--all', remote]).stdout;
  if (!target || target.includes('\n') || git(input.worktree, ['remote', 'get-url', '--push', '--all', remote]).stdout !== target) return { blocker: invalid };
  if (git(input.worktree, ['status', '--porcelain=v1', '--untracked-files=all']).stdout) {
    return { blocker: { ...invalid, code: 'worktree-not-clean', summary: 'Delivery worktree has unverified changes.', nextAction: 'Preserve the changes and verify a clean checkout.' } };
  }
  const head = git(input.worktree, ['rev-parse', 'HEAD']).stdout;
  if (head !== input.testedCommit) return { blocker: { code: 'tested-tree-mismatch', summary: 'Worktree HEAD differs from the commit bound to verification.', repository: input.repository, worktree: input.worktree, expected: input.testedCommit, observed: head, nextAction: 'Rerun invalidated checks on the exact current HEAD.' } };
  const observedBefore = remoteSha(input.worktree, remote, branch);
  if (observedBefore !== input.expectedRemoteBefore) return { blocker: { code: 'remote-main-advanced', summary: 'Remote main advanced after reconciliation.', repository: input.repository, worktree: input.worktree, expected: input.expectedRemoteBefore, observed: observedBefore, nextAction: 'Create a new clean reconciliation worktree from observed remote main, replay task commits, and rerun invalidated checks.' } };
  const targetDigest = createHash('sha256').update(JSON.stringify([remote, branch, target])).digest('hex');
  return { plan: { targetDigest, repository: input.repository, worktree: input.worktree, remote, branch, remoteBefore: observedBefore, testedCommit: input.testedCommit, args: ['push', '--no-follow-tags', '--', remote, `${head}:refs/heads/${branch}`] } };
}

export function executeTestedTreePush(plan: NormalPushPlan): { pushed?: { remoteBefore: string; remoteAfter: string; testedCommit: string }; blocker?: GitBlocker } {
  const checked = planTestedTreePush({ ...plan, expectedRemoteBefore: plan.remoteBefore });
  if (!checked.plan) return { blocker: checked.blocker };
  const args = checked.plan.args;
  if (plan.targetDigest !== checked.plan.targetDigest || !Array.isArray(plan.args) || args.length !== plan.args.length || args.some((arg, index) => plan.args[index] !== arg)) {
    return { blocker: { code: 'invalid-input', summary: 'Push plan differs from the verified command.', repository: plan.repository, worktree: plan.worktree, nextAction: 'Regenerate the plan on the tested commit.' } };
  }
  const pushed = git(plan.worktree, args, true);
  if (pushed.status !== 0) return { blocker: { code: 'push-rejected', summary: pushed.stderr || pushed.stdout || 'Normal push was rejected.', repository: plan.repository, worktree: plan.worktree, nextAction: 'Fetch current remote main and reconcile normally; never force-push.' } };
  const remoteAfter = remoteSha(plan.worktree, plan.remote, plan.branch);
  if (remoteAfter !== plan.testedCommit) return { blocker: { code: 'remote-observation-mismatch', summary: 'Observed remote SHA differs from tested commit.', repository: plan.repository, worktree: plan.worktree, expected: plan.testedCommit, observed: remoteAfter, nextAction: 'Stop delivery claims and inspect remote branch protection or competing writes.' } };
  return { pushed: { remoteBefore: plan.remoteBefore, remoteAfter, testedCommit: plan.testedCommit } };
}

export function pushTestedTree(input: { repository: string; worktree: string; remote?: string; branch?: string; expectedRemoteBefore: string; testedCommit: string }): { pushed?: { remoteBefore: string; remoteAfter: string; testedCommit: string }; blocker?: GitBlocker } {
  const planned = planTestedTreePush(input);
  return planned.blocker ? { blocker: planned.blocker } : executeTestedTreePush(planned.plan!);
}

export function observeRemoteAndCi(input: { repository: string; checkout: string; remote?: string; branch?: string; testedCommit: string; ci: { commit?: string; status: 'success' | 'failure' | 'pending' | 'unavailable'; url?: string } }): { remoteSha: string; ci: typeof input.ci; delivered: boolean; blocker?: GitBlocker } {
  const observed = remoteSha(input.checkout, input.remote ?? 'origin', input.branch ?? 'main');
  if (observed !== input.testedCommit) return { remoteSha: observed, ci: input.ci, delivered: false, blocker: { code: 'remote-observation-mismatch', summary: 'Remote branch does not contain the tested commit as its current SHA.', repository: input.repository, expected: input.testedCommit, observed, nextAction: 'Reconcile current remote main and verify the resulting tested commit.' } };
  if (input.ci.status !== 'success' || input.ci.commit !== observed) return { remoteSha: observed, ci: input.ci, delivered: false, blocker: { code: 'ci-not-green', summary: `CI observation is ${input.ci.status} and does not confirm the tested commit.`, repository: input.repository, observed: input.ci.url ?? input.ci.status, nextAction: 'Wait for or repair the exact commit CI result before claiming delivery.' } };
  return { remoteSha: observed, ci: input.ci, delivered: true };
}

export function recordGitIntegration(input: { testedTree: string; localCommit: string; remoteCommit: string }): { complete: boolean; reason: string } {
  if (![input.testedTree, input.localCommit, input.remoteCommit].every(fullCommit)) return { complete: false, reason: 'invalid-commit' };
  if (input.testedTree !== input.localCommit) return { complete: false, reason: 'tested-tree-mismatch' };
  if (input.localCommit !== input.remoteCommit) return { complete: false, reason: 'remote-commit-mismatch' };
  return { complete: true, reason: 'exact-commit-observed' };
}

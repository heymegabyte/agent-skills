import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const runbook = readFileSync(join(root, 'control-plane', 'DURABLE-EXECUTION.md'), 'utf8');
const releaseRole = readFileSync(join(root, 'agents', 'release-manager.md'), 'utf8');

test('runbook names every governed runtime transition and recovery surface', () => {
  for (const name of [
    'registerDurableTask', 'dispatchReadyTaskInRun', 'claimRepositoryIntegrationWriterLease',
    'saveRunState', 'loadRunState', 'resumeRunFromCheckpoint', 'reassignStalledTaskDispatch',
    'prepareReconciliationWorktree', 'replayTaskCommits', 'affectedChecks', 'planTestedTreePush',
    'executeTestedTreePush', 'observeRemoteAndCi',
  ]) assert.match(runbook, new RegExp(`\\b${name}\\b`), name);
  for (const section of ['Bounded task briefs and ownership', 'Integration-writer lease', 'Worker handoff', 'Failure recovery', 'Executable simulations']) assert.ok(runbook.includes(section));
});

test('documented transitions match the runtime safety boundaries', () => {
  assert.match(runbook, /pending \+ ready -> running -> succeeded with evidence/);
  assert.match(runbook, /one active lease exists per repository/);
  assert.match(runbook, /remote SHA equals the tested commit/);
  assert.match(runbook, /never rebased, reset, stashed or blanket-staged/);
  assert.match(runbook, /never force-push/);
  assert.match(releaseRole, /DURABLE-EXECUTION\.md/);
});

test('simulation and graph registration examples parse and have distinct purposes', () => {
  const blocks = [...runbook.matchAll(/```bash\n([\s\S]*?)```/g)].map((match) => match[1]);
  assert.equal(blocks.length, 2);
  for (const block of blocks) {
    const syntax = spawnSync('bash', ['-n'], { input: block, encoding: 'utf8' });
    assert.equal(syntax.status, 0, syntax.stderr);
    assert.doesNotMatch(block, /(?:push|fetch|deploy|curl|gh\s)/);
  }
  const [simulation, binding] = blocks;
  assert.deepEqual(simulation.replace(/\\\n/g, ' ').trim().split(/\s+/), [
    'node', '--experimental-strip-types', '--test',
    'tests/orchestration-run-state-durability.test.ts',
    'tests/integration-writer-leases.test.ts',
    'tests/idempotent-task-dispatch.test.ts',
    'tests/exact-resume.test.ts',
    'tests/maintenance-recursion-guards.test.ts',
    'tests/git-reconciliation.test.ts',
  ]);
  assert.match(binding, /^EMDASH_CONTEXT_GRAPH_BINDING=\$\(node .*bin\/context-graph-query\.ts/);
  assert.ok(binding.includes('--binding "$CBM_BINARY" "$RUN_STATE" "$TASK_ID" "$REPO_ID" "$WORKTREE") || exit 1'));
  assert.match(binding, /\nexport EMDASH_CONTEXT_GRAPH_BINDING\s*$/);
});

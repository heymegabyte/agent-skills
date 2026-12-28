import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  compileSwarmWaves,
  planMultiSwarmExecution,
  TOP_15_SWARM_STRATEGIES,
} from '../bin/multi-swarm-orchestrator.ts';
import { conveneScrumQuorum } from '../bin/scrum-deliberation-quorum.ts';

const [base] = conveneScrumQuorum('Build a settings panel').dagTasks;
function task(id: string, portLease: number, path: string, dependsOn: string[] = []) {
  return { ...base, id, dependsOn, worktreeSlot: 'wt-' + id, portLease, ownedFiles: [path] };
}

test('independent writers cannot overlap by path, directory, case or Unicode spelling', () => {
  for (const [left, right] of [
    ['src/a.ts', 'src/a.ts'],
    ['src/**', 'src/a.ts'],
    ['src/a.ts', 'src/'],
    ['src/UI/**', 'src/ui/main.ts'],
    ['src/café.ts', 'src/cafe\u0301.ts'],
    ['src/**', 'src/lib/**'],
  ]) {
    assert.throws(
      () => compileSwarmWaves([task('one', 4100, left), task('two', 4200, right)]),
      /collision/i,
    );
  }
  assert.equal(
    compileSwarmWaves([task('one', 4100, 'src/a/**'), task('two', 4200, 'src/ab/file')]).length,
    1,
  );
});

test('path reuse requires an actual dependency even when task wave numbers differ', () => {
  const first = task('one', 4100, 'src/**');
  const other = task('two', 4200, 'docs/readme.md');
  const last = task('three', 4300, 'src/lib.ts', ['two']);
  assert.throws(() => compileSwarmWaves([first, other, last]), /collision/i);
  other.dependsOn = ['one'];
  assert.equal(compileSwarmWaves([first, other, last]).length, 3);
});

test('unsafe and ambiguous claims cannot enter the manifest', () => {
  for (const path of [
    '',
    '/**',
    '/tmp/a',
    '../a',
    'a/../b',
    'src/./a',
    'src//b',
    'src/*.ts',
    'src/**/a',
    'a\\b',
    'C:/b',
    ' .',
    'src/a ',
    'a\nfile',
    '.git/index',
    'src/.GIT/config',
  ]) {
    assert.throws(() => compileSwarmWaves([task('one', 4100, path)]), /path/i, path);
  }
  const item = task('one', 4100, 'src/a.ts');
  assert.throws(() => compileSwarmWaves([{ ...item, worktreeSlot: ' wt-one' }]), /worktree/i);
  assert.throws(() => compileSwarmWaves([{ ...item, id: 'one ' }]), /task id/i);
  assert.throws(() => compileSwarmWaves([{ ...item, planningOnly: false as true }]), /planning/i);
  assert.deepEqual(
    compileSwarmWaves([{ ...item, ownedFiles: [] }])[0].parallelWorkers[0].ownedFiles,
    [],
  );
});

test('both documentation and product plans distinguish proposed checks from operations', () => {
  for (const prompt of ['Update the README', 'Build an app with settings and plugin catalog']) {
    const plan = planMultiSwarmExecution(prompt);
    assert.equal(plan.planningOnly, true);
    assert.deepEqual(plan.executionEvidence, {
      resourcesReserved: false,
      workersLaunched: false,
      releaseAuthorized: false,
    });
    assert.equal(plan.finishLineChecklist.cloudflareDeployAndDomainVerify, false);
    assert.deepEqual(plan.finishLineChecklist.triadSync, []);
    plan.top15StrategiesEnabled.pop();
    assert.equal(TOP_15_SWARM_STRATEGIES.length, 15);
  }
});

test('all fifteen numbered planning checks are documented in manifest order', () => {
  const doc = readFileSync(
    new URL('../06-build-and-slice-loop/parallel-swarm-planning.md', import.meta.url),
    'utf8',
  );
  const labels = [...doc.matchAll(/^(\d+)\. \*\*([^*]+)\*\*/gm)].map(
    ([, n, label]) => n + '. ' + label,
  );
  assert.deepEqual(labels, TOP_15_SWARM_STRATEGIES);
});

test('an empty CLI request cannot silently plan an unrelated app', () => {
  const cli = fileURLToPath(new URL('../bin/multi-swarm-orchestrator.ts', import.meta.url));
  const missing = spawnSync(process.execPath, [cli, ' '], { encoding: 'utf8' });
  assert.equal(missing.status, 2);
  assert.equal(missing.stdout, '');
  assert.match(missing.stderr, /usage/i);
  const valid = spawnSync(process.execPath, [cli, 'Update the README'], { encoding: 'utf8' });
  assert.equal(valid.status, 0, valid.stderr);
  assert.equal(JSON.parse(valid.stdout).executionEvidence.workersLaunched, false);
});

test('portable slot aliases collide within a wave and blank API input is refused', () => {
  const left = task('left', 4100, 'left.ts');
  const right = task('right', 4200, 'right.ts');
  assert.throws(
    () => compileSwarmWaves([left, { ...right, worktreeSlot: left.worktreeSlot.toUpperCase() }]),
    /worktree/i,
  );
  assert.throws(() => planMultiSwarmExecution(' \t '), /nonempty/i);
});

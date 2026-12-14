import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compileSwarmWaves, planMultiSwarmExecution } from '../bin/multi-swarm-orchestrator.ts';
import { conveneScrumQuorum } from '../bin/scrum-deliberation-quorum.ts';

const graph = () => JSON.parse(readFileSync(new URL('../templates/task-graph.json', import.meta.url), 'utf8'));
const tasks = () => conveneScrumQuorum('Build a settings panel').dagTasks;

test('the sample release verifies billing and visual changes before launch', () => {
  const nodes = graph().nodes;
  const dependencies = (id: string) => nodes.find((node: { id: string }) => node.id === id).dependencies;
  assert.ok(dependencies('test-001').includes('payment-001'));
  assert.ok(dependencies('test-001').includes('polish-001'));
  assert.ok(dependencies('launch-001').includes('test-001'));
});

test('a task cannot overwrite a previous ID or repeat an input', () => {
  const [root, next] = tasks();
  assert.throws(() => compileSwarmWaves([root, root]), /duplicate/i);
  assert.throws(() => compileSwarmWaves([root, { ...next, dependsOn: [root.id, root.id] }]), /duplicate/i);
  assert.throws(() => compileSwarmWaves([next]), /unknown dependency/i);
  assert.throws(() => compileSwarmWaves([{ ...root, dependsOn: [next.id] }, next]), /cycle/i);
});

test('parallel leases must not collide and ordered tasks may reuse a lease', () => {
  const [root, next] = tasks();
  const peer = { ...next, id: 'peer', ownedFiles: ['other.ts'], worktreeSlot: 'other' };
  assert.throws(() => compileSwarmWaves([root, next, peer]), /port/i);
  assert.throws(() => compileSwarmWaves([root, next, { ...peer, worktreeSlot: next.worktreeSlot, portLease: 4210 }]), /worktree/i);
  assert.equal(compileSwarmWaves([root, next, { ...peer, dependsOn: [next.id] }]).length, 3);
});

test('the advisory plan snapshots owned paths without aliasing input', () => {
  const input = tasks();
  const [first] = compileSwarmWaves(input);
  input[0].ownedFiles.push('late');
  assert.ok(!first.parallelWorkers[0].ownedFiles.includes('late'));
});

test('only interactive plans include release viewport targets', () => {
  const docs = planMultiSwarmExecution('Update the README').finishLineChecklist;
  assert.equal(docs.cloudflareDeployAndDomainVerify, false);
  assert.deepEqual(docs.e2eBreakpoints, []);
  const app = planMultiSwarmExecution('Build a settings panel').finishLineChecklist;
  assert.deepEqual(app.e2eBreakpoints, [375, 390, 768, 1024, 1280, 1920]);
});

test('validate the shipped graph and detect stale derived data', async () => {
  const { checkTaskGraph } = await import('../bin/check-task-graph.ts');
  assert.deepEqual(checkTaskGraph(graph()), { planningOnly: true, tasks: 10, waves: 7, criticalPathMinutes: 90 });
  const stale = graph();
  stale.edges.pop();
  assert.throws(() => checkTaskGraph(stale), /edges/);
  const early = graph();
  early.parallel_groups.wave_5.push('test-001');
  assert.throws(() => checkTaskGraph(early), /wave_5/);
  const missing = graph();
  missing.nodes[1].skill_refs[0] = '10-design';
  assert.throws(() => checkTaskGraph(missing), /10-design/);
  const timing = graph();
  timing.nodes[0].estimated_minutes += 1;
  assert.throws(() => checkTaskGraph(timing), /duration/);
  const progress = graph();
  progress.completion.completed = 1;
  assert.throws(() => checkTaskGraph(progress), /completed/);
});

test('plans reject disconnected work, conflicting outputs and mislabelled completion', async () => {
  const { checkTaskGraph } = await import('../bin/check-task-graph.ts');
  const orphan = graph();
  orphan.nodes.push({ ...orphan.nodes[0], id: 'orphan', outputs: ['src/orphan.ts'] });
  assert.throws(() => checkTaskGraph(orphan), /orphan/);
  const overlap = graph();
  overlap.nodes[2].outputs.push('src/components/');
  assert.throws(() => checkTaskGraph(overlap), /collision/);
  const runtime = graph();
  runtime.planningOnly = false;
  assert.throws(() => checkTaskGraph(runtime), /planningOnly/);
  const assigned = graph();
  assigned.agent_assignments.agent_1.push('infra-001');
  assert.throws(() => checkTaskGraph(assigned), /agent_1/);
});

test('the checker reports a JSON summary or exits unsuccessfully on a different document', () => {
  const cli = fileURLToPath(new URL('../bin/check-task-graph.ts', import.meta.url));
  const good = spawnSync(process.execPath, [cli], { encoding: 'utf8' });
  assert.equal(good.status, 0, good.stderr);
  assert.equal(JSON.parse(good.stdout).criticalPathMinutes, 90);
  const other = fileURLToPath(new URL('../package.json', import.meta.url));
  const bad = spawnSync(process.execPath, [cli, other], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.equal(bad.stdout, '');
  assert.match(bad.stderr, /planningOnly/);
});

test('an invalid port or cyclic self-dependency cannot enter a schedule', () => {
  const [first] = tasks();
  for (const portLease of [0, 65536, 1.5]) {
    assert.throws(() => compileSwarmWaves([{ ...first, portLease }]), /port/i);
  }
  assert.throws(() => compileSwarmWaves([{ ...first, dependsOn: [first.id] }]), /cycle/i);
});

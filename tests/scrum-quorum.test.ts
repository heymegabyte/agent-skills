import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { conveneScrumQuorum, writeScrumArtifacts } from '../bin/scrum-deliberation-quorum.ts';
import { compileSwarmWaves } from '../bin/multi-swarm-orchestrator.ts';

test('a documentation request does not introduce product work or simulated decisions', () => {
  const plan = conveneScrumQuorum('Update the README');
  assert.equal(plan.planningOnly, true);
  assert.deepEqual(plan.dissentRegister, []);
  assert.ok(plan.consensusDecisions.every((item) => item.startsWith('Proposal')));
  assert.doesNotMatch(plan.synthesisDirective, /convened/);
  assert.deepEqual(plan.dagTasks.map((task) => task.id.slice(0, 7)), ['task-01', 'task-08', 'task-09']);
  assert.doesNotMatch(JSON.stringify(plan.dagTasks), /deploy|plugin|settings|browser/i);
});

test('audit surfaces change both the plan and the selected roles', () => {
  const prompt = 'Fix a workflow';
  const defaults = conveneScrumQuorum(prompt);
  assert.ok(defaults.dagTasks.every((task) => !['C02', 'C03'].includes(task.category)));
  const catalog = conveneScrumQuorum(prompt, ['Extensible Plugin Catalog']);
  assert.equal(catalog.dagTasks.filter((task) => task.category === 'C03').length, 2);
  assert.ok(catalog.selectedAgents.some((agent) => agent.agentId === 'backend-engineer'));
  const settings = conveneScrumQuorum(prompt, ['Settings & Preferences']);
  assert.ok(settings.dagTasks.some((task) => task.category === 'C02'));
  assert.ok(settings.dagTasks.every((task) => task.category !== 'C03'));
  assert.notEqual(conveneScrumQuorum(prompt, ['a b']).meetingId, conveneScrumQuorum(prompt, ['a', 'b']).meetingId);
});

test('every selected implementation precedes both test waves and final review', () => {
  const plan = conveneScrumQuorum('Build an app with settings and plugin catalog');
  const waves = compileSwarmWaves(plan.dagTasks);
  const wave = (id: string) => waves.findIndex((w) => w.parallelWorkers.some((task) => task.taskId === id));
  const tasks = plan.dagTasks;
  assert.equal(tasks.length, 9);
  for (const check of tasks.slice(5, 7)) {
    for (const impl of tasks.slice(1, 5)) {
      assert.ok(check.dependsOn.includes(impl.id));
      assert.ok(wave(impl.id) < wave(check.id));
    }
  }
  for (const task of tasks.slice(0, -1)) assert.ok(wave(task.id) < wave(tasks.at(-1)!.id));
});

test('owners, roles and allocation metrics agree with every proposed task', () => {
  for (const prompt of ['Update docs', 'Build UI', 'Add settings', 'Create plugins', 'Build an app with api billing ui settings plugins performance database deployment docs']) {
    const plan = conveneScrumQuorum(prompt);
    const roster = new Set(plan.selectedAgents.map((a) => a.agentId));
    assert.ok(roster.size >= 4 && roster.size <= 7);
    assert.equal(new Set([...roster, ...plan.excludedAgents]).size, 28);
    assert.equal(new Set(plan.selectedAgents.map((a) => a.harness)).size, 3);
    assert.ok(plan.dagTasks.every((t) => roster.has(t.assignedAgent)));
    const total = plan.dagTasks.length;
    const offloaded = plan.dagTasks.filter((t) => t.assignedHarness === 'opencode-deepseek').length;
    assert.deepEqual(plan.offloadMetrics, {
      totalTasks: total, frontierTasks: total - offloaded, opencodeDeepseekTasks: offloaded,
      offloadPercentage: Math.round(100 * offloaded / total),
    });
  }
});

test('serialized synthesis and standalone task arrays carry planning evidence', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'quorum-plan-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const plan = conveneScrumQuorum('Add a settings panel');
  writeScrumArtifacts(plan, dir);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'scrum-synthesis.json'), 'utf8')), plan);
  const graph = JSON.parse(readFileSync(join(dir, 'task-graph.json'), 'utf8'));
  assert.deepEqual(graph, plan.dagTasks);
  for (const task of graph) assert.equal(task.planningOnly, true);
});

test('a documentation-only request stays scoped even with incidental product gaps', () => {
  const plan = conveneScrumQuorum('Document plugin settings in the README', ['Extensible Plugin Catalog']);
  assert.equal(plan.dagTasks.length, 3);
  assert.ok(plan.categoricalSaturation.every((item) => !['C02', 'C03'].includes(item.categoryId)));
});

test('a mixed implementation and documentation request retains implementation checks', () => {
  const plan = conveneScrumQuorum('Fix the API and update the README');
  assert.ok(plan.dagTasks.some((task) => task.id.startsWith('task-06-')));
});

test('several documentation targets still describe a narrow request', () => {
  const plan = conveneScrumQuorum('Update the README and docs');
  assert.equal(plan.dagTasks.length, 3);
});

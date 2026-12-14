#!/usr/bin/env node
import { readFileSync, statSync } from 'node:fs';
import { isCliEntrypoint } from './cli-entrypoint.ts';
import { dependencyWaves } from './multi-swarm-orchestrator.ts';
import { validateOwnershipGraph } from './swarm-execution-kernel.ts';
import { validateSchemaInstance } from './validate-schema-instance.ts';

interface PlanningNode {
  id: string;
  dependencies: string[];
  outputs: string[];
  priority: string;
  skill_refs: string[];
  estimated_minutes: number;
}
interface TaskGraph {
  project: { estimated_duration_minutes: number };
  nodes: PlanningNode[];
  edges: { from: string; to: string }[];
  parallel_groups: { _comment: string } & Record<`wave_${number}`, string[]>;
  completion: { total_nodes: number };
}

function ownedPath(value: string): string {
  const path = value.replace(/\/$/, '');
  if (/[\\:*?\x00-\x1f]/.test(path) || path.trim() !== path ||
      path.split('/').some(segment => ['', '.', '..'].includes(segment))) {
    throw new Error(`Expected a relative output path: ${value}`);
  }
  return path;
}

export function checkTaskGraph(input: unknown) {
  const schema = JSON.parse(readFileSync(new URL('../schemas/task-graph.schema.json', import.meta.url), 'utf8'));
  const errors = validateSchemaInstance(schema, input);
  if (errors.length) throw new Error(errors.join('; '));
  const graph = input as TaskGraph;
  const nodes = graph.nodes.map(node => ({
    ...node, dependsOn: node.dependencies, ownedPaths: node.outputs.map(ownedPath),
  }));
  const waves = dependencyWaves(nodes);
  validateOwnershipGraph(nodes);

  const terminal = nodes.filter(node => node.priority === 'final');
  if (terminal.length !== 1) throw new Error('Expected one final task');
  const edges = new Set<string>();
  const parents = new Set<string>();
  for (const node of nodes) {
    for (const skill of node.skill_refs) {
      const url = new URL(`../${skill}/SKILL.md`, import.meta.url);
      if (!statSync(url, { throwIfNoEntry: false })?.isFile()) throw new Error(`${node.id}: unknown skill ${skill}`);
    }
    for (const parent of node.dependencies) {
      parents.add(parent);
      edges.add(`${parent}:${node.id}`);
    }
  }
  // In a finite DAG every path ends at a sink. Require the release to be the only sink.
  for (const node of nodes) {
    if (node !== terminal[0] && !parents.has(node.id)) throw new Error(`${node.id} does not lead to the final task`);
  }
  if (graph.edges.length !== edges.size || graph.edges.some(edge => !edges.delete(`${edge.from}:${edge.to}`))) {
    throw new Error('Graph edges disagree with the node dependencies');
  }
  if (graph.completion.total_nodes !== nodes.length) throw new Error('Incorrect completion.total_nodes');
  if (Object.keys(graph.parallel_groups).length !== waves.length + 1) throw new Error('Incorrect wave count');
  const finish = new Map<string, number>();
  for (const [index, wave] of waves.entries()) {
    const key = `wave_${index + 1}` as const;
    const expected = new Set(wave.map(node => node.id));
    const declared = graph.parallel_groups[key];
    if (!declared || declared.length !== expected.size || declared.some(id => !expected.has(id))) {
      throw new Error(`${key} disagrees with the dependency schedule`);
    }
    for (const node of wave) {
      const start = node.dependencies.reduce((latest, id) => Math.max(latest, finish.get(id)!), 0);
      finish.set(node.id, start + node.estimated_minutes);
    }
  }
  const criticalPathMinutes = finish.get(terminal[0].id)!;
  if (graph.project.estimated_duration_minutes !== criticalPathMinutes) {
    throw new Error(`Expected project duration of ${criticalPathMinutes} minutes on the critical path`);
  }
  return { planningOnly: true, tasks: nodes.length, waves: waves.length, criticalPathMinutes };
}

if (isCliEntrypoint(import.meta.url)) {
  try {
    if (process.argv.length > 3) throw new Error('Usage: node bin/check-task-graph.ts [plan.json]');
    const path = process.argv[2] ?? new URL('../templates/task-graph.json', import.meta.url);
    console.log(JSON.stringify(checkTaskGraph(JSON.parse(readFileSync(path, 'utf8')))));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

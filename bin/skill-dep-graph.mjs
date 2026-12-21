#!/usr/bin/env node
/** Show pack co-membership. Usage: node bin/skill-dep-graph.mjs [--pack NAME] [--dot] */
import { inventory, options } from './lib/skill-health.mjs';

export function adjacency(packs) {
  const graph = new Map();
  for (const [pack, members] of packs) {
    for (const member of members) {
      if (!graph.has(member)) graph.set(member, { packs: [], neighbors: new Set() });
      const node = graph.get(member);
      node.packs.push(pack);
      for (const other of members) if (other !== member) node.neighbors.add(other);
    }
  }
  return graph;
}

function printGraph(graph, packs) {
  console.log('Pack co-membership');
  console.log('Graph source: ' + packs.size + (packs.size === 1 ? ' pack, ' : ' packs, ') + graph.size + ' unique members');
  for (const member of [...graph.keys()].sort()) {
    const node = graph.get(member);
    console.log('  ' + member + ' [in: ' + node.packs.join(', ') + ']');
    const neighbors = [...node.neighbors].sort();
    for (const other of neighbors.slice(0, 10)) console.log('    └─ ' + other);
    if (neighbors.length > 10) console.log('    └─ ... and ' + (neighbors.length - 10) + ' more');
  }
  for (const [name, members] of packs) {
    if (members.length > 15) console.log('Review pack scope: ' + name + ' (' + members.length + ' members)');
  }
}

export function dotGraph(graph, packs) {
  const lines = ['strict graph SkillDeps {', '  rankdir=LR;', '  node [shape=box, style="filled,rounded"];'];
  const colors = ['#7C3AED', '#00E5FF', '#50AAE3', '#FF6B6B', '#48BB78', '#F6AD55', '#FC8181',
    '#68D391', '#63B3ED', '#F6E05E', '#B794F4', '#F687B3', '#4FD1C5', '#FBD38D', '#9AE6B4'];

  const palette = new Map([...packs.keys()].map((name, i) => [name, colors[i % colors.length]]));
  const ids = [...graph.keys()].sort();
  for (const id of ids) {
    const owners = graph.get(id).packs;
    const color = owners.length === 1 ? palette.get(owners[0]) : '#999999';
    const label = id.replace(/[-/]/g, '\\n');
    lines.push('  "' + id + '" [label="' + label + '", fillcolor="' + color + '22"];');
  }
  for (const id of ids) {
    for (const other of [...graph.get(id).neighbors].sort()) {
      if (id < other) lines.push('  "' + id + '" -- "' + other + '";');
    }
  }
  return [...lines, '}'].join('\n');
}

if (import.meta.main) {
  try {
    const { pack, dot } = options({ dot: { type: 'boolean' } });
    const { packs } = inventory(pack, { graphOnly: true });
    const graph = adjacency(packs);
    if (dot) console.log(dotGraph(graph, packs));
    else printGraph(graph, packs);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

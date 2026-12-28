#!/usr/bin/env node
/**
 * Rank rule hubs and identify isolated rules using the crosslink audit catalog.
 * Run node bin/audit-crosslink-graph.mjs [--json] [--ci].
 * Isolated rules remain advisory. Invalid inputs and empty rule inventories exit 2.
 */
import { parseArgs } from 'node:util';
import { catalog, links } from './lib/crosslinks.mjs';

// Use file identities for edges. Keep short slugs in the rule-only report.
// Repeated mentions carry repeated weight. Non-rule targets receive inbound
// rank but only rules contribute outgoing references to this graph.
function graph() {
  const { rules, resolve } = catalog();
  if (!rules.size) throw new Error('No Markdown rules to rank');
  const outgoing = new Map([...rules.keys()].map(file => [file, []]));
  const inbound = new Map();
  let edges = 0;
  for (const file of rules.keys()) {
    for (const { slug } of links(file)) {
      const target = resolve(slug);
      if (!target) continue;
      if (!outgoing.has(target)) outgoing.set(target, []);
      outgoing.get(file).push(target);
      inbound.set(target, (inbound.get(target) ?? 0) + 1);
      edges++;
    }
  }
  return { rules, outgoing, inbound, edges };
}

// Twenty fixed iterations preserve the report's comparison window. Distribute
// the score of nodes with no outgoing links uniformly alongside teleportation.
function pageRank(outgoing) {
  const damping = 0.85;
  const nodes = [...outgoing.keys()];
  let rank = new Map(nodes.map(node => [node, 1 / nodes.length]));
  for (let round = 0; round < 20; round++) {
    let dangling = 0;
    for (const [node, targets] of outgoing) if (!targets.length) dangling += rank.get(node);
    const base = (1 - damping + damping * dangling) / nodes.length;
    const next = new Map(nodes.map(node => [node, base]));
    for (const [node, targets] of outgoing) {
      if (!targets.length) continue;
      const share = damping * rank.get(node) / targets.length;
      for (const target of targets) next.set(target, next.get(target) + share);
    }
    rank = next;
  }
  return rank;
}

function report({ rules, outgoing, inbound }) {
  const scores = pageRank(outgoing);
  const isolated = [];
  const candidates = [];
  for (const [file, slug] of rules) {
    const count = inbound.get(file) ?? 0;
    if (!count && !outgoing.get(file).length) isolated.push(slug);
    candidates.push({ slug, score: scores.get(file), inbound: count });
  }
  const hubs = candidates
    .sort((a, b) => b.score - a.score || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, 15)
    .map(row => ({ ...row, score: Number(row.score.toFixed(4)) }));
  return { hubs, isolated: isolated.sort() };
}

function human({ hubs, isolated }, { rules, outgoing, edges }) {
  console.log('\n## Cross-link Graph Report\n');
  console.log(`Nodes: ${outgoing.size} | Edges: ${edges} | Rules scanned: ${rules.size}`);
  console.log('\n### Top 15 Hub Rules\n');
  console.log('| Rank | Slug | PageRank Score | Inbound Links |');
  console.log('|---|---|---|---|');
  hubs.forEach(({ slug, score, inbound }, index) => {
    console.log(`| ${index + 1} | \`${slug}\` | ${score.toFixed(4)} | ${inbound} |`);
  });
  console.log(`\n### Isolated Rules (0 inbound + 0 outbound) — ${isolated.length} for review\n`);
  if (!isolated.length) console.log('None — all rules are connected.');
  for (const slug of isolated) console.log(`- \`${slug}\``);
}

try {
  const { values } = parseArgs({ options: { json: { type: 'boolean' }, ci: { type: 'boolean' } } });
  const data = graph();
  const result = report(data);
  if (values.json) console.log(JSON.stringify(result, null, 2));
  else human(result, data);
} catch (error) {
  console.error('Cross-link graph failed', error.message);
  process.exitCode = 2;
}

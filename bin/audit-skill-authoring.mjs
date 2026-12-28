#!/usr/bin/env node
/**
 * Check top-level skills and rules with the router's Python 3 and PyYAML parser.
 * --root DIR selects a catalog. --json returns the audit dashboard envelope.
 * --ci exits 1 on HIGH findings. Operational failures exit 2 in all modes.
 */
import { lstatSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { scanCatalog } from './lib/audit-catalog.mjs';

const EMPTY = '0 declared dependencies — DAG empty (ok)';

// Advisory wording heuristic. The skill format does not require a specific phrase.
function descriptionIssue(description) {
  if (!description) return 'Missing description frontmatter';
  const text = description.trim().replace(/\s+/g, ' ');
  if (text.length < 30) return 'Short description. Check that it explains purpose and activation.';
  if (!/\b(?:\w+ing |use (?:this skill )?when\b|not when\b)/i.test(text)) {
    return 'Check that the description explains what this does and when to use it.';
  }
}

function hasEvalPath(dir) {
  return lstatSync(join(dir, 'evals'), { throwIfNoEntry: false })?.isDirectory()
    || lstatSync(join(dir, '__eval__.json'), { throwIfNoEntry: false })?.isFile();
}

// Iterative DFS keeps a path index for each active node. Report one witness
// per back edge, including self-references. A completed branch may be shared.
function detectCycles(graph) {
  const cycles = [];
  const visited = new Set();
  const active = new Map();
  const stack = [];
  function enter(id) {
    visited.add(id);
    active.set(id, stack.length);
    stack.push({ id, neighbors: graph.get(id).values() });
  }
  for (const id of graph.keys()) {
    if (visited.has(id)) continue;
    enter(id);
    while (stack.length) {
      const node = stack.at(-1);
      const { value: target, done } = node.neighbors.next();
      if (done) {
        active.delete(node.id);
        stack.pop();
      } else if (active.has(target)) {
        const path = stack.slice(active.get(target)).map(frame => frame.id);
        cycles.push([...path, target].join(' → '));
      } else if (graph.has(target) && !visited.has(target)) {
        enter(target);
      }
    }
  }
  return cycles;
}

function audit(root) {
  const entries = scanCatalog(root, { authoring: true });
  const items = [];
  const graph = new Map();
  const owners = new Map();
  let skillDirs = 0;
  let ruleHeadingFallbacks = 0;
  let sharedRoutingSkills = 0;
  for (const { file, invalid, description, heading, sharedRouting, dependencies = [] } of entries) {
    const skill = file.endsWith('/SKILL.md') && !file.startsWith('rules/');
    const id = skill ? dirname(file) : file.slice(0, -3);
    if (owners.has(id)) throw new Error(`Duplicate catalog identifier: ${id}`);
    owners.set(id, file);
    graph.set(id, new Set(dependencies));
    if (invalid) {
      items.push({ file, check: 'invalid-frontmatter', severity: 'HIGH',
        message: 'Check YAML delimiters, unique keys and dependency lists.' });
    } else if (!skill && !description && heading) {
      // discover_skills uses the first H1 as its rule summary.
      ruleHeadingFallbacks++;
    } else {
      const message = descriptionIssue(description);
      if (message) items.push({ file, check: 'description-template', severity: 'MEDIUM', message });
    }
    if (skill) {
      skillDirs++;
      if (sharedRouting && !invalid) sharedRoutingSkills++;
      else if (!hasEvalPath(join(root, id))) {
        items.push({ file, check: 'eval-presence', severity: 'MEDIUM',
          message: 'Expected a positive routing case, an evals/ directory or an __eval__.json file.' });
      }
    }
  }

  let hasDeps = false;
  for (const [id, targets] of graph) {
    for (const target of targets) {
      hasDeps = true;
      if (!graph.has(target)) {
        items.push({ file: owners.get(id), check: 'missing-dependency', severity: 'HIGH',
          message: `Missing dependency: ${JSON.stringify(target)}` });
      }
    }
  }
  const incomplete = items.some(item => item.severity === 'HIGH');
  const cycles = detectCycles(graph);
  for (const cycle of cycles) {
    items.push({ file: '(dependency-DAG)', check: 'dependency-DAG', severity: 'HIGH',
      message: `Cycle detected: ${cycle}` });
  }
  const high = items.filter(item => item.severity === 'HIGH').length;
  return {
    sharedRoutingSkills, ruleHeadingFallbacks,
    totalFiles: entries.length, skillDirs, ruleFiles: entries.length - skillDirs,
    dagStatus: cycles.length ? 'CYCLE_DETECTED' : incomplete ? 'INCOMPLETE' : hasDeps ? 'acyclic' : EMPTY,
    findings: { HIGH: high, MEDIUM: items.length - high, total: items.length },
    items,
  };
}

function printReport({ sharedRoutingSkills, ruleHeadingFallbacks, totalFiles, skillDirs, ruleFiles, dagStatus, findings, items }) {
  const count = check => items.filter(item => item.check === check).length;
  const status = dagStatus === 'CYCLE_DETECTED' ? `${count('dependency-DAG')} CYCLE(S) detected`
    : dagStatus === 'acyclic' ? 'Acyclic — no cycles detected' : dagStatus;
  console.log(`audit-skill-authoring — ${totalFiles} files (${skillDirs} skills + ${ruleFiles} rules)`);
  console.log(`\n[DAG] ${status}`);
  console.log(`\n[description-template] ${count('description-template')} file(s) flagged (MEDIUM)`);
  console.log(`[rule-heading] ${ruleHeadingFallbacks} rule(s) use a heading fallback`);
  console.log(`[routing] ${sharedRoutingSkills} skill(s) have positive shared routing cases (presence only)`);
  console.log(`[eval-presence] ${count('eval-presence')}/${skillDirs} skill dir(s) without recognized evaluation paths or positive routing cases (MEDIUM)`);
  console.log(`\nSummary: HIGH=${findings.HIGH} MEDIUM=${findings.MEDIUM} TOTAL=${findings.total}`);
  if (items.length) console.log('\n--- Findings ---');
  for (const item of items) console.log(`[${item.severity}] ${item.check} | ${item.file}\n  ${item.message}`);
}

try {
  const { values } = parseArgs({ options: {
    root: { type: 'string' }, json: { type: 'boolean' }, ci: { type: 'boolean' },
  } });
  const report = audit(values.root ?? resolve(import.meta.dirname, '..'));
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else printReport(report);
  if (values.ci && report.findings.HIGH) process.exitCode = 1;
} catch (error) {
  console.error('Authoring audit failed:', error.message);
  process.exitCode = 2;
}

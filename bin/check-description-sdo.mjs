#!/usr/bin/env node
// check-description-sdo.mjs — advisory linter for skill-description quality.
//
// Local heuristics for the opening phrase, trigger vocabulary and workflow prose.
// Uses the shared Python release parser for YAML and field validation.
// Usage:
//   node bin/check-description-sdo.mjs           # human-readable
//   node bin/check-description-sdo.mjs --json     # { meta, violations[], summary }
//   node bin/check-description-sdo.mjs --ci        # exit 1 on any violation

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { inventory, report, root } from './lib/skill-advisories.mjs';

// Workflow-summary red flags — if ANY of these appear in the description, it's
// summarizing WHAT the skill does instead of WHEN to use it.
const WORKFLOW_MARKERS = [
  'write a test', 'watch it fail', 'write minimal code',
  'dispatches a subagent', 'subagent per task', 'code review between',
  'step by step', 'step-by-step', 'first you', 'then you',
  'RED-GREEN-REFACTOR', 'red green refactor',
  'this skill covers', 'this skill provides', 'this skill helps',
  'how to', 'guide to', 'workflow for',
];

const scan = inventory();
const violations = [];
let rows = [];
try {
  const parser = fileURLToPath(new URL('./lib/advisory_descriptions.py', import.meta.url));
  rows = JSON.parse(execFileSync('python3', ['-B', parser, ...scan.documents.keys()], {
    cwd: root, timeout: 15000, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  }));
  if (rows.length !== scan.documents.size) throw new Error('incomplete projection');
} catch {
  scan.errors.push('Unable to parse descriptions. Check Python 3, PyYAML and the release parser.');
  rows = [];
}

for (const { file, description, invalid } of rows) {
  if (invalid) {
    violations.push({ file, kind: 'invalid-frontmatter', detail: 'invalid skill metadata' });
    continue;
  }
  const desc = description.trim();
  if (!desc) {
    violations.push({ file, kind: 'missing-description', detail: 'missing or blank description' });
    continue;
  }
  const size = [...description].length;
  if (size > 1024) {
    violations.push({ file, kind: 'description-too-long', detail: size + ' characters (max 1024)' });
  }
  const lower = desc.toLowerCase().replace(/\s+/g, ' ');
  const hits = WORKFLOW_MARKERS.filter(marker => lower.includes(marker.toLowerCase()));
  if (hits.length) {
    violations.push({ file, kind: 'workflow-summary', detail: hits.slice(0, 3).join(', ') });
  }
  const opening = /^use when\b/;
  if (!opening.test(lower)) {
    violations.push({ file, kind: 'no-use-when', detail: 'start with “Use when”' });
  }
  const terms = new Set(lower.replace(opening, '').match(/`[^`]+`|[\p{L}\p{N}][\p{L}\p{M}\p{N}_-]*/gu));
  if (terms.size < 8) {
    violations.push({ file, kind: 'few-triggers', detail: terms.size + ' distinct terms (aim for 8)' });
  }
}

violations.sort((a, b) => a.file.localeCompare(b.file));
report(scan, violations, '✓ description checks passed', 'Description guidance',
  v => '  ' + v.kind.padEnd(20) + ' ' + v.file + ' — ' + v.detail);

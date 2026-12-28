#!/usr/bin/env node
// Local advisory dashboard. --ci remains informational. --json emits rows and totals.
import { spawnSync } from 'node:child_process';
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const AUDITS = [
  { script: 'audit-crosslink-graph.mjs',      label: 'crosslink-graph', ratingBasis: 'review' },
  { script: 'audit-mcp-fleet.mjs',            label: 'mcp-fleet', ratingBasis: 'confidence' },
  { script: 'audit-rule-metadata.mjs',        label: 'rule-metadata', ratingBasis: 'confidence' },
  { script: 'audit-skill-authoring.mjs',      label: 'skill-authoring', ratingBasis: 'severity' },
  { script: 'skill-health-report.mjs',        label: 'skill-health', ratingBasis: 'review' },
  { script: 'audit-contradictions.mjs',       label: 'contradictions', ratingBasis: 'confidence' },
  { script: 'audit-near-duplicates.mjs',      label: 'near-duplicates', ratingBasis: 'review' },
  { script: 'audit-trigger-collisions.mjs',   label: 'trigger-collisions', ratingBasis: 'confidence' },
  { script: 'audit-skill-discoverability.mjs', label: 'skill-discoverability', ratingBasis: 'confidence' },
  { script: 'audit-path-scope.mjs',            label: 'path-scope', ratingBasis: 'confidence' },
  { script: 'audit-dead-paths.mjs',            label: 'dead-paths', ratingBasis: 'confidence' },
  { script: 'audit-always-load-budget.mjs',    label: 'always-load', ratingBasis: 'budget' },
];

function check(condition) {
  if (!condition) throw new Error('invalid report');
}

function counts(high = 0, medium = 0, low = 0) {
  return { total: high + medium + low, high, medium, low };
}

function length(items) {
  check(Array.isArray(items));
  return items.length;
}

function rated(items, expected, field = 'confidence') {
  check(length(items) === expected);
  const result = counts();
  for (const item of items) {
    const level = item?.[field];
    check(['HIGH', 'MEDIUM', 'LOW'].includes(level));
    result[level.toLowerCase()]++;
    result.total++;
  }
  return result;
}

function exceeded({ tokens, budget, over }) {
  check([tokens, budget].every(n => Number.isSafeInteger(n) && n >= 0));
  check(over === (tokens > budget));
  return Number(over);
}

function extractCounts(label, data) {
  const { summary, findings } = data;
  check(!data.error && !summary?.error);
  switch (label) {
    case 'crosslink-graph':
      return counts(0, length(data.isolated));
    case 'skill-health':
      return counts(0, length(data.reviewCandidates));
    case 'near-duplicates':
      check(length(data.pairs) === summary.candidateCount);
      return counts(0, summary.candidateCount);
    case 'rule-metadata':
    case 'skill-discoverability':
      return rated(findings, summary.flagged);
    case 'path-scope':
      return rated(findings, summary.overScoped);
    case 'dead-paths':
      return rated(findings, summary.dead);
    case 'contradictions':
      return rated(data.candidates, data.totalCandidates);
    case 'trigger-collisions': {
      const result = rated(data.collisions, summary.collisionCount);
      check(result.high === summary.highCollisions);
      return result;
    }
    case 'mcp-fleet': {
      const result = rated(findings, length(findings));
      const levels = summary.findings_by_confidence;
      check(result.high === levels.HIGH && result.medium === levels.MEDIUM && result.low === levels.LOW);
      return result;
    }
    case 'skill-authoring': {
      const result = rated(data.items, findings.total, 'severity');
      check(result.high === findings.HIGH && result.medium === findings.MEDIUM && !result.low);
      return result;
    }
    case 'always-load':
      return counts(exceeded(data.tier1) + exceeded(data.eligible));
    default:
      throw new Error('unsupported audit');
  }
}

// Several producers call process.exit immediately after writing. A regular
// file keeps their writes synchronous even for reports larger than a pipe.
function capture(script) {
  const directory = mkdtempSync(join(tmpdir(), 'audit-all-'));
  const output = join(directory, 'report.json');
  try {
    const fd = openSync(output, 'wx', 0o600);
    let result;
    try {
      result = spawnSync(process.execPath, [join(import.meta.dirname, script), '--json'], {
        stdio: ['ignore', fd, 'ignore'], timeout: 30000, killSignal: 'SIGKILL',
      });
    } finally {
      closeSync(fd);
    }
    if (result.error) return { failure: result.error.code ?? 'launch failed' };
    if (result.signal) return { failure: result.signal };
    if (result.status !== 0) return { failure: 'exit ' + result.status };
    if (statSync(output).size > 32 * 1024 * 1024) return { failure: 'report exceeds 32 MiB' };
    return { bytes: readFileSync(output) };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function runAudit({ label: name, script }) {
  const skipped = skipReason => ({ name, ...counts(), status: 'skipped', skipReason });
  let phase = 'capture failed';
  try {
    const { bytes, failure } = capture(script);
    if (failure) return skipped(failure);
    phase = 'non-JSON output';
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    phase = 'invalid report';
    return { name, ...extractCounts(name, data), status: 'ok' };
  } catch {
    return skipped(phase);
  }
}

const rows = AUDITS.map(audit => ({ ...runAudit(audit), ratingBasis: audit.ratingBasis }));
const totals = counts();
const totalsBasis = 'mixed';
for (const row of rows) {
  if (row.status === 'ok') {
    for (const key of Object.keys(totals)) totals[key] += row[key];
  }
}
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ rows, totals, totalsBasis }, null, 2));
} else {
  console.log('\n── Advisory Audit Dashboard ─────────────────────────────────────────────');
  console.log('  H/M/L use the scale shown on each row. Shared triggers measure confidence in a phrase match.');
  for (const row of [...rows, { name: 'TOTAL', ...totals, ratingBasis: totalsBasis }]) {
    const summary = row.status === 'skipped'
      ? `(skipped: ${row.skipReason})`
      : `${String(row.total).padStart(4)} findings (H:${row.high} M:${row.medium} L:${row.low})`;
    console.log(`  ${row.name.padEnd(28)}: ${summary}  [${row.ratingBasis}]`);
  }
}

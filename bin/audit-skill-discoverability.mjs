#!/usr/bin/env node
/**
 * audit-skill-discoverability.mjs
 *
 * Audits rules/*.md and [0-9][0-9]-*\/SKILL.md files for weak discoverability:
 * also covers unnumbered top-level skills. Checks triggers, metadata and missing
 * one-line summaries. Files with no frontmatter at all are skipped silently.
 * Priority 1 entries and files with `paths: ["*"]` are always-loaded and legitimately need no triggers.
 *
 * Requires Python 3 and the router’s PyYAML dependency. Use --root DIR to audit another catalog.
 * node bin/audit-skill-discoverability.mjs
 * node bin/audit-skill-discoverability.mjs --json
 * node bin/audit-skill-discoverability.mjs --ci   # exits 1 only on HIGH findings
 */

import { basename, dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { hasIntroduction, scanCatalog } from './lib/audit-catalog.mjs';

function echoesName(file, triggers) {
  const name = basename(file) === 'SKILL.md'
    ? basename(dirname(file)).replace(/^\d{2}-/, '')
    : basename(file, '.md');
  const compact = phrase => phrase.toLowerCase().replace(/[-_\s]+/g, '');
  const stem = compact(name);
  return triggers.every(phrase => compact(phrase) && stem.includes(compact(phrase)));
}

function auditFile({ file, invalid, skipped, triggers, always, body }) {
  if (skipped) return [];
  const findings = [];
  const add = (kind, confidence, detail) => findings.push({ file, kind, confidence, detail });
  if (invalid) {
    add('invalid-frontmatter', 'HIGH', 'Check the YAML delimiters, unique keys and routing field types.');
    return findings;
  }
  const historicalIndex = file === 'rules/CHANGELOG.md' && triggers?.length === 0;
  if (!always && !historicalIndex) {
    const phrases = [...new Set((triggers ?? []).map(value => value.trim().toLowerCase()))];
    if (!phrases.length) {
      add('no-triggers', 'HIGH', triggers ? 'Empty trigger list' : 'Missing triggers key');
    } else {
      if (phrases.length === 1) {
        add('thin-triggers', 'MEDIUM', 'Only one distinct trigger phrase. Add another user phrasing.');
      }
      if (echoesName(file, phrases)) {
        add('trigger-equals-name', 'MEDIUM', 'All triggers echo the name. Add a phrase describing the task.');
      }
    }
  }
  if (!hasIntroduction(body)) {
    add('no-summary', 'MEDIUM', 'Add a sentence after the H1 title before the next heading.');
  }
  return findings;
}

/** @typedef {{file: string, kind: string, confidence: string, detail: string}} Finding */
const KIND_ORDER = ['invalid-frontmatter', 'no-triggers', 'thin-triggers', 'trigger-equals-name', 'no-summary'];

/**
 * Print a human-readable grouped report to stdout.
 *
 * @param {Finding[]} findings
 * @param {number} scanned
 */
function printHumanReport(findings, scanned) {
  const byKind = /** @type {Record<string, Finding[]>} */ ({});
  for (const f of findings) {
    (byKind[f.kind] ??= []).push(f);
  }

  const kindLabels = {
    'invalid-frontmatter': 'invalid-frontmatter [HIGH]   — malformed routing metadata',
    'no-triggers':         'no-triggers         [HIGH]   — no routing triggers (not always-load)',
    'thin-triggers':       'thin-triggers        [MEDIUM] — only 1 trigger phrase',
    'trigger-equals-name': 'trigger-equals-name  [MEDIUM] — trigger only echoes file name',
    'no-summary':          'no-summary           [MEDIUM] — no one-line description in body',
  };

  let anyFindings = false;
  for (const kind of KIND_ORDER) {
    const group = byKind[kind];
    if (!group || !group.length) continue;
    anyFindings = true;
    console.log(`\n## ${kindLabels[kind] ?? kind} (${group.length})\n`);
    for (const f of group) {
      console.log(`  ${f.file}`);
      console.log(`    ${f.detail}`);
    }
  }

  if (!anyFindings) {
    console.log('\nAll files pass discoverability checks.');
  }

  console.log('\n---');
  console.log(`Files scanned : ${scanned}`);
  console.log(`Flagged total : ${findings.length}`);
  for (const kind of KIND_ORDER) {
    const count = (byKind[kind] ?? []).length;
    if (count) console.log(`  ${kind.padEnd(24)}: ${count}`);
  }
}

/**
 * Emit JSON output to stdout.
 *
 * @param {Finding[]} findings
 * @param {number} scanned
 */
function printJsonReport(findings, scanned) {
  const countByKind = /** @type {Record<string, number>} */ ({});
  for (const f of findings) countByKind[f.kind] = (countByKind[f.kind] ?? 0) + 1;

  const output = {
    summary: {
      scanned,
      flagged: findings.length,
      byKind: countByKind,
    },
    findings,
  };
  console.log(JSON.stringify(output, null, 2));
}

// ---------------------------------------------------------------------------
try {
  const { values } = parseArgs({ options: {
    root: { type: 'string' }, json: { type: 'boolean' }, ci: { type: 'boolean' },
  } });
  const entries = scanCatalog(values.root ?? resolve(import.meta.dirname, '..'));
  const findings = entries.flatMap(auditFile);
  if (values.json) printJsonReport(findings, entries.length);
  else printHumanReport(findings, entries.length);
  if (values.ci && findings.some(f => f.confidence === 'HIGH')) process.exitCode = 1;
} catch (error) {
  console.error('Discovery audit failed:', error.message);
  process.exitCode = 2;
}

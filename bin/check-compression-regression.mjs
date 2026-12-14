#!/usr/bin/env node
/**
 * check-compression-regression.mjs
 *
 * Lock in compression gains — fail when a rules/*.md file grows significantly
 * vs git HEAD without an explicit justification marker.
 *
 * Protects the compression arc from silent re-bloat.
 *
 * @example
 *   node bin/check-compression-regression.mjs            # human-readable report
 *   node bin/check-compression-regression.mjs --json     # machine-readable JSON
 *   node bin/check-compression-regression.mjs --ci       # 1 for growth, 2 for incomplete audit
 */

import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const GROWTH_THRESHOLD_PCT = 20;

function countLines(text) {
  const endings = text.match(/\r\n?|\n/g)?.length ?? 0;
  return endings + (text && !/[\r\n]$/.test(text) ? 1 : 0);
}

// Recognize the two top-level directives, excluding examples in fenced blocks.
function hasJustificationMarker(content) {
  let fence;
  for (const line of content.split(/\r\n?|\n/)) {
    const match = /^ {0,3}(\x60{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (match && match[1].startsWith(fence) && !match[2].trim()) fence = undefined;
    } else if (match) {
      if (match[1][0] === '~' || !match[2].includes('\x60')) fence = match[1];
    } else if (/^ {0,3}(?:##[ \t]+Why this grew(?:[ \t]+#+)?[ \t]*$|<!-- grow-ok -->)/.test(line)) {
      return true;
    }
  }
  return false;
}

// Resolve HEAD once. Object IDs avoid quoting and pathspec interpretation.
// Parse batch records by byte length so Unicode and embedded newlines are safe.
function readBaselines(repoRoot, files) {
  const git = (args, input) => execFileSync('git', args, {
    cwd: repoRoot, input, timeout: 30000, maxBuffer: 64 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  if (git(['rev-parse', '--show-prefix']).toString().replace(/\n$/, '')) throw new Error('Expected repository root');
  const tree = git(['ls-tree', '-rz', '--full-tree', 'HEAD', '--', 'rules/']);
  const objects = new Map();
  for (const row of tree.toString().split('\0')) {
    if (!row) continue;
    const tab = row.indexOf('\t');
    const [mode, kind, id] = row.slice(0, tab).split(' ');
    const path = row.slice(tab + 1);
    if (!files.has(path)) continue;
    if (!mode.startsWith('100') || kind !== 'blob') throw new Error('Expected regular rule');
    objects.set(path, id);
  }
  const counts = new Map();
  if (!objects.size) return counts;
  const batch = git(['cat-file', '--batch'], [...objects.values()].join('\n') + '\n');
  let offset = 0;
  for (const [path, id] of objects) {
    const newline = batch.indexOf(10, offset);
    if (newline < 0) throw new Error('Missing Git header');
    const [oid, type, size] = batch.toString('ascii', offset, newline).split(' ');
    const end = newline + 1 + Number(size);
    if (oid !== id || type !== 'blob' || batch[end] !== 10) throw new Error('Invalid Git blob');
    counts.set(path, countLines(batch.toString('utf8', newline + 1, end)));
    offset = end + 1;
  }
  return counts;
}

function runAudit(repoRoot) {
  const rulesDir = join(repoRoot, 'rules');
  const summary = {
    filesChecked: 0, filesWithBaseline: 0, violationCount: 0,
    thresholdPct: GROWTH_THRESHOLD_PCT, rulesDir,
  };
  const violations = [];
  const result = { summary, violations };
  let files;
  try {
    if (!lstatSync(rulesDir).isDirectory()) throw new Error();
    files = readdirSync(rulesDir).filter(name => name.endsWith('.md')).sort();
  } catch {
    summary.error = 'Could not read rules/ directory';
    return result;
  }
  let counts;
  try {
    counts = readBaselines(repoRoot, new Set(files.map(name => 'rules/' + name)));
  } catch {
    summary.error = 'Could not read the Git HEAD baseline for rules/. Check the repository root and object availability.';
    return result;
  }

  const unreadable = [];
  for (const name of files) {
    const file = 'rules/' + name;
    const path = join(rulesDir, name);
    let content;
    try {
      if (!lstatSync(path).isFile()) throw new Error();
      content = readFileSync(path, 'utf8');
    } catch {
      unreadable.push(file);
      continue;
    }
    summary.filesChecked++;
    const headLines = counts.get(file);
    if (headLines === undefined) continue;
    summary.filesWithBaseline++;
    if (headLines === 0) continue;
    const currentLines = countLines(content);
    const growth = (currentLines - headLines) * 100;
    if (growth > GROWTH_THRESHOLD_PCT * headLines && !hasJustificationMarker(content)) {
      violations.push({
        file, headLines, currentLines,
        growthPct: Math.round(growth * 10 / headLines) / 10,
        confidence: 'HIGH',
      });
    }
  }
  if (unreadable.length) summary.error = 'Unreadable or nonregular rules ' + JSON.stringify(unreadable);
  summary.violationCount = violations.length;
  return result;
}

// Output formatters
// ---------------------------------------------------------------------------

/**
 * Render a human-readable report to stdout.
 *
 * @param {{ summary: object, violations: object[] }} result - Audit result.
 */
function printHuman(result) {
  const { summary, violations } = result;

  console.log('\nCompression Regression Check\n' + '─'.repeat(40));
  console.log(`Rules dir      : ${summary.rulesDir}`);
  console.log(`Files checked  : ${summary.filesChecked}`);
  console.log(`With baseline  : ${summary.filesWithBaseline}`);
  console.log(`Threshold      : >${summary.thresholdPct}% growth`);
  console.log(`Violations     : ${summary.violationCount}`);

  if (summary.error) {
    console.log(`\nERROR: ${summary.error}`);
    if (!violations.length) return;
  }

  if (violations.length === 0) {
    console.log('\n✓ No compression regressions detected.');
    return;
  }

  console.log('\nVIOLATIONS:\n');
  for (const v of violations) {
    console.log(`  FAIL  ${v.file}`);
    console.log(`        HEAD: ${v.headLines} lines  →  now: ${v.currentLines} lines  (+${v.growthPct}%)`);
    console.log(`        Fix : add "## Why this grew" section or <!-- grow-ok --> comment`);
    console.log();
  }
}

/**
 * Render JSON output to stdout.
 *
 * @param {{ summary: object, violations: object[] }} result - Audit result.
 */
function printJson(result) {
  console.log(JSON.stringify(result, null, 2));
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const repoRoot = join(__dirname, '..');

const args = process.argv.slice(2);
const isJson = args.includes('--json');
const isCi = args.includes('--ci');

const result = runAudit(repoRoot);

if (isJson) {
  printJson(result);
} else {
  printHuman(result);
}

if (isCi) process.exitCode = result.summary.error ? 2 : result.violations.length ? 1 : 0;

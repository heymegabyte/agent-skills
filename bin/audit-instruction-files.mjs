#!/usr/bin/env node
/**
 * Audit Markdown under rules/ for line budgets, hedge words and filler phrases.
 * Run node bin/audit-instruction-files.mjs [--json] [--ci].
 * A normal run is advisory. CI exits 1 for budget or filler violations.
 * Invalid invocations and unreadable or empty rule sets exit 2.
 *
 * Language checks skip leading metadata, top-level fences, HTML comments
 * and single-line code spans. This is a line linter, not a Markdown renderer.
 * Suppress both language checks on one line with <!-- validator-ignore -->
 * or select a check with <!-- validator-ignore: filler --> or : hedge.
 * The budget always includes metadata, blank lines and suppressed lines.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parseArgs } from 'node:util';

const ROOT = join(import.meta.dirname, '..');
const RULES = join(ROOT, 'rules');
const PROSE_LINE_LIMIT = 200;
const TOTAL_LINE_LIMIT = 500;

// Keep the existing priority order and report at most one hit per check and line.
function patterns(phrases) {
  return phrases.map(phrase => ({
    phrase,
    pattern: new RegExp(
      String.raw`(?<![\p{L}\p{N}\p{M}_])` + phrase.replaceAll(' ', '[ \\t]+') + String.raw`(?![\p{L}\p{N}\p{M}_])`,
      'iu',
    ),
  }));
}
const HEDGES = patterns([
  'should', 'try to', 'ideally', 'where possible', 'as appropriate', 'as needed', 'if possible', 'might want to',
]);
const FILLER = patterns([
  'please', 'make sure', 'be careful', 'remember to', 'in order to', 'it is important to', 'note that', 'as a reminder',
]);

function discover(directory, files) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) discover(path, files);
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(relative(ROOT, path).split(sep).join('/'));
  }
}

function splitLines(raw) {
  if (!raw) return [];
  const lines = raw.split(/\r\n?|\n/);
  if (lines.at(-1) === '') lines.pop();
  return lines;
}

// Pair runs of identical length. Pre-index closers so a row of unmatched
// delimiters does not require a new search through the line for every run.
function inline(text, state) {
  const runs = [...text.matchAll(/`+/g)];
  const next = new Map();
  const pairs = new Map();
  for (let i = runs.length - 1; i >= 0; i--) {
    const { index, 0: marker } = runs[i];
    const end = next.get(marker.length);
    if (end !== undefined) pairs.set(index, end);
    next.set(marker.length, index + marker.length);
  }

  const ignore = new Set();
  let visible = '';
  let start = 0;
  for (let i = 0; i < text.length;) {
    if (state.comment || text.startsWith('<!--', i)) {
      const close = text.indexOf('-->', state.comment ? i : i + 4);
      if (!state.comment && close !== -1) {
        const comment = text.slice(i + 4, close).trim();
        if (comment === 'validator-ignore') {
          ignore.add('hedge');
          ignore.add('filler');
        } else if (comment.startsWith('validator-ignore:')) {
          for (const kind of comment.slice('validator-ignore:'.length).split(/[,|]/)) {
            ignore.add(kind.trim().toLowerCase());
          }
        }
      }
      state.comment = close === -1;
      visible += text.slice(start, i) + ' ';
      start = i = state.comment ? text.length : close + 3;
    } else if (text[i] === '\\') {
      i += 2;
    } else if (pairs.has(i)) {
      // Keep words on opposite sides of a code example out of the same phrase.
      visible += text.slice(start, i) + '\uFFFC';
      start = i = pairs.get(i);
    } else {
      i++;
    }
  }
  return { visible: visible + text.slice(start), ignore };
}

function audit(file, report) {
  const raw = readFileSync(join(ROOT, file), 'utf8');
  const lines = splitLines(raw);
  const delimiter = /^---[ \t]*$/;
  const headerEnd = delimiter.test(lines[0])
    ? lines.findIndex((line, i) => i > 0 && delimiter.test(line)) : -1;
  const state = { comment: false };
  let fence;
  let codeLines = 0;
  for (let i = headerEnd + 1; i < lines.length; i++) {
    const text = lines[i];
    if (fence) {
      codeLines++;
      if (fence.test(text)) fence = null;
      continue;
    }
    const opening = !state.comment && /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(text);
    if (opening && (opening[1][0] === '~' || !opening[2].includes('`'))) {
      const marker = opening[1];
      fence = new RegExp('^ {0,3}' + marker[0] + '{' + marker.length + ',}[ \\t]*$');
      codeLines++;
      continue;
    }

    const { visible, ignore } = inline(text, state);
    if (!ignore.has('hedge')) {
      for (const { pattern } of HEDGES) {
        const match = pattern.exec(visible);
        if (!match) continue;
        report.hedges.push({ file, line: i + 1, text, word: match[0], confidence: 'MEDIUM' });
        break;
      }
    }
    if (!ignore.has('filler')) {
      const hit = FILLER.find(({ pattern }) => pattern.test(visible));
      if (hit) report.filler.push({ file, line: i + 1, text, phrase: hit.phrase, confidence: 'HIGH' });
    }
  }
  const proseLines = lines.length - codeLines;
  const flagged = proseLines > PROSE_LINE_LIMIT || lines.length > TOTAL_LINE_LIMIT;
  // Historical rough estimate in UTF-16 code units, including line terminators.
  report.budget.push({ file, lines: lines.length, estTokens: Math.ceil(raw.length / 4), codeLines, proseLines, flagged });
}

function printHumanReport(report) {
  const { budget, hedges, filler, summary } = report;

  console.log('\n=== CHECK 1 — Token/Size Budget ===');
  const flaggedBudget = budget.filter(r => r.flagged);
  if (flaggedBudget.length === 0) {
    console.log('  (no violations)');
  } else {
    for (const r of flaggedBudget) {
      console.log(`  HIGH  ${r.file}`);
      console.log(`        lines=${r.lines}  prose=${r.proseLines}  code=${r.codeLines}  ~${r.estTokens} tokens`);
    }
  }

  console.log('\n=== CHECK 2 — Hedge Language (advisory) ===');
  if (hedges.length === 0) {
    console.log('  (no violations)');
  } else {
    let lastFile = '';
    for (const h of hedges) {
      if (h.file !== lastFile) {
        console.log(`\n  ${h.file}`);
        lastFile = h.file;
      }
      const snippet = h.text.trim().slice(0, 100);
      console.log(`    MEDIUM  L${h.line}  [${h.word}]  ${snippet}`);
    }
  }

  console.log('\n=== CHECK 3 — Filler Phrases ===');
  if (filler.length === 0) {
    console.log('  (no violations)');
  } else {
    let lastFile = '';
    for (const f of filler) {
      if (f.file !== lastFile) {
        console.log(`\n  ${f.file}`);
        lastFile = f.file;
      }
      const snippet = f.text.trim().slice(0, 100);
      console.log(`    HIGH    L${f.line}  ["${f.phrase}"]  ${snippet}`);
    }
  }

  console.log('\n=== Summary ===');
  console.log(`  Files scanned : ${summary.filesScanned}`);
  console.log(`  Files excluded: ${summary.filesExcluded}`);
  console.log(`  Budget HIGH   : ${summary.budgetHigh}  (prose >${PROSE_LINE_LIMIT} lines OR total >${TOTAL_LINE_LIMIT} lines)`);
  console.log(`  Hedge MEDIUM  : ${summary.hedgeCount}  (advisory — hedge words)`);
  console.log(`  Filler HIGH   : ${summary.fillerCount}  (CI-blocking)`);
}

function main() {
  const { values } = parseArgs({ options: { json: { type: 'boolean' }, ci: { type: 'boolean' } } });
  const files = [];
  discover(RULES, files);
  const report = { summary: {}, budget: [], hedges: [], filler: [] };
  for (const file of files.sort()) {
    if (file.includes('/_archived/') || file.endsWith('/principles-incident-log.md')) continue;
    audit(file, report);
  }
  const { budget, hedges, filler } = report;
  if (!budget.length) throw new Error('No eligible Markdown rules');
  const budgetHigh = budget.filter(entry => entry.flagged).length;
  report.summary = {
    filesScanned: budget.length,
    filesExcluded: files.length - budget.length,
    budgetHigh,
    hedgeCount: hedges.length,
    fillerCount: filler.length,
  };
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else printHumanReport(report);
  if (values.ci && (budgetHigh || filler.length)) process.exitCode = 1;
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}

#!/usr/bin/env node
/**
 * validate-fail-mode.mjs — checks the project's fail-fast-build-fail-soft-prod rule.
 * Review auth/payment handlers for explicit rejection. This syntax check cannot
 * establish runtime HTTP behavior or resolve schema types.
 *
 * Usage: node validate-fail-mode.mjs [--fix] [--dry-run] [--ci] [--root=DIR]
 * --fix      Change standalone schema.safeParse calls to throwing parse calls
 *            after confirmation (automatic in CI). Review exception handling.
 * --dry-run  Preview eligible edits without writing, even with --fix
 * --ci       Emit NDJSON on stdout instead of interactive diagnostics
 * --root     Project directory (default cwd)
 * Exit 0 for clean, fixed or skipped, 1 for remaining findings, 2 for errors.
 */

import { lstatSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import { parse } from '@babel/parser';

const CI = process.argv.slice(2).includes('--ci');
const validator = 'validate-fail-mode';

function report(fields, message) {
  if (CI) console.log(JSON.stringify({ validator, ...fields, ts: new Date().toISOString() }));
  else console.error(message);
}

function collectTargetFiles(root) {
  const files = [];
  function entries(dir) {
    const info = lstatSync(dir, { throwIfNoEntry: false });
    if (!info || info.isSymbolicLink()) return [];
    return readdirSync(dir, { withFileTypes: true });
  }
  function walk(dir, filter) {
    for (const entry of entries(dir)) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path, filter);
      else if (entry.isFile() && filter.test(entry.name)) files.push(path);
    }
  }

  // Check each optional ancestor before descending into a source tree.
  const named = /^(?:auth|payment).*\.tsx?$/;
  const src = join(root, 'src');
  if (lstatSync(src, { throwIfNoEntry: false })?.isDirectory()) {
    for (const dir of ['auth', 'payments']) walk(join(src, dir), /\.tsx?$/);
    walk(join(src, 'worker'), named);
  }
  walk(join(root, 'workers'), named);
  const apps = join(root, 'apps');
  for (const app of entries(apps)) {
    if (app.isDirectory()) walk(join(apps, app.name, 'src'), named);
  }
  return files.sort();
}

function scanFile(root, path) {
  const file = relative(root, path);
  const source = readFileSync(path, 'utf8');
  const plugins = ['typescript', 'decorators-legacy'];
  if (path.endsWith('.tsx')) plugins.push('jsx');
  let program;
  try {
    program = parse(source, { sourceType: 'unambiguous', plugins }).program;
  } catch (error) {
    throw new Error(file + ': ' + error.message);
  }
  const lines = source.split(/\r\n?|\n|\u2028|\u2029/);
  const findings = [];
  const edits = [];

  function add(node, id, label) {
    const line = node.loc.start.line;
    findings.push({ file, line, id, label, text: lines[line - 1].trim() });
  }

  function visit(node, parent, inCatch = false, returned = null) {
    if (node.type === 'CallExpression' || node.type === 'OptionalCallExpression') {
      const member = node.callee;
      if ((member.type === 'MemberExpression' || member.type === 'OptionalMemberExpression') &&
          !member.computed && member.property.name === 'safeParse') {
        add(member.property, 'safeParse-in-security-path', 'Review safeParse() and explicit 401/403 handling');
        // The result shapes differ. Never rewrite a consumer or change optional chaining.
        if (parent.type === 'ExpressionStatement' && node.type === 'CallExpression' &&
            member.type === 'MemberExpression' && member.object.type !== 'OptionalMemberExpression') {
          edits.push(member.property);
        }
      }
    }
    // Report once per return expression, ignoring comments, strings and callback bodies.
    if (node.type === 'ReturnStatement' && inCatch) returned = { node, reported: false };
    if (node.type === 'NumericLiteral' && node.value === 200 && returned && !returned.reported) {
      add(returned.node, 'catch-swallows-auth-with-200', 'Review catch returning 200 in auth/payment');
      returned.reported = true;
    }
    if (/Function|Method/.test(node.type)) {
      inCatch = false;
      returned = null;
    }
    const inside = node.type === 'CatchClause' || inCatch;
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const child of value) if (child?.type) visit(child, node, inside, returned);
      } else if (value?.type) visit(value, node, inside, returned);
    }
  }
  visit(program);
  return { path, file, source, findings, edits };
}

function applyFix({ path, source, edits }) {
  if (!lstatSync(path).isFile() || readFileSync(path, 'utf8') !== source) {
    throw new Error('Source changed during review: ' + path);
  }
  let cursor = 0;
  let output = '';
  for (const { start, end } of edits.sort((a, b) => a.start - b.start)) {
    output += source.slice(cursor, start) + 'parse';
    cursor = end;
  }
  writeFileSync(path, output + source.slice(cursor), 'utf8');
}

async function confirm(count) {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  return new Promise(resolve => {
    rl.once('close', () => resolve(false));
    rl.question('Rewrite standalone safeParse calls in ' + count + ' file(s)? [y/N] ', answer => {
      resolve(answer.trim().toLowerCase() === 'y');
      rl.close();
    });
  });
}

function summarize(scans) {
  const findings = scans.flatMap(scan => scan.findings);
  for (const item of findings) {
    report({ status: 'violation', ...item }, item.file + ':' + item.line + ' [' + item.id + '] ' + item.label);
  }
  const violations = findings.length;
  const status = violations ? 'fail' : 'pass';
  report({ status, files_scanned: scans.length, violations },
    '[' + status + '] ' + violations + ' violation(s) across ' + scans.length + ' file(s).');
  return violations ? 1 : 0;
}

async function main() {
  const { values } = parseArgs({ options: {
    fix: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, ci: { type: 'boolean' },
    root: { type: 'string', default: process.cwd() },
  } });
  const { root, fix } = values;
  if (!root || !statSync(root).isDirectory()) throw new Error('Expected a project directory');
  const files = collectTargetFiles(root);
  if (!files.length) {
    report({ status: 'skipped', message: 'No auth/payment files found', root },
      '[skip] No auth/payment source files found under ' + root);
    return 0;
  }

  const scans = files.map(path => scanFile(root, path));
  const candidates = scans.filter(scan => scan.edits.length);
  if (!fix || values['dry-run'] || !candidates.length) {
    const code = summarize(scans);
    if (values['dry-run']) {
      for (const { file, edits } of candidates) {
        report({ action: 'dry-run-would-fix', file, occurrences: edits.length },
          '[dry-run] Would rewrite ' + edits.length + ' standalone call(s) in ' + file);
      }
    }
    return code;
  }

  if (!CI) {
    summarize(scans);
    if (!await confirm(candidates.length)) {
      console.error('[aborted] No files modified.');
      return 1;
    }
  }
  for (const scan of candidates) {
    applyFix(scan);
    report({ status: 'fixed', file: scan.file }, '[fixed] ' + scan.file);
  }
  const checked = files.map(path => scanFile(root, path));
  if (checked.some(scan => scan.findings.length)) return summarize(checked);
  report({ status: 'fix-complete' }, '[done] Rechecked all scanned files.');
  return 0;
}

try {
  process.exitCode = await main();
} catch (error) {
  report({ status: 'error', message: error.message }, '[error] ' + error.message);
  process.exitCode = 2;
}

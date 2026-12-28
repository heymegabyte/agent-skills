#!/usr/bin/env node
/**
 * Offline Wrangler policy check. No provider queries or legal conclusions.
 * Usage: node bin/validate-data-residency.mjs [--root=DIR] [--ci]
 *        [--jurisdiction=eu|us] [--dry-run] [--fix]
 * Policy and limitations: reference/data-residency-by-default.md.
 * Exit 0 for matching declarations or explicit project skip, 1 for unresolved
 * findings, 2 for input or I/O errors. In CI, stdout is NDJSON.
 */
import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { getNodeValue, parseTree, visit } from 'jsonc-parser';
import { parse as parseToml } from 'smol-toml';

const ci = process.argv.slice(2).includes('--ci');
const isTable = value => value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date);
const nonblank = value => typeof value === 'string' && value.trim().length > 0;
const jurisdictions = ['eu', 'us'];

function requireInput(valid, message) {
  if (!valid) throw new Error(message);
}

function report(data, message) {
  if (ci) console.log(JSON.stringify({ validator: 'validate-data-residency', ...data, ts: new Date().toISOString() }));
  else console.error(message);
}

function options() {
  const { values, tokens } = parseArgs({ tokens: true, options: {
    root: { type: 'string' }, jurisdiction: { type: 'string' },
    fix: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, ci: { type: 'boolean' },
  } });
  const names = tokens.map(token => token.name);
  requireInput(new Set(names).size === names.length, 'Duplicate argument');
  requireInput(values.root === undefined || nonblank(values.root), 'Invalid root');
  requireInput(values.jurisdiction === undefined || jurisdictions.includes(values.jurisdiction), 'Expected eu or us');
  return values;
}

function decode(file, source) {
  try {
    if (file.endsWith('.toml')) return parseToml(source);
    const jsonc = file.endsWith('.jsonc');
    const settings = { allowTrailingComma: jsonc, disallowComments: !jsonc };
    const objects = [];
    visit(source, {
      onObjectBegin() { objects.push(new Set()); },
      onObjectEnd() { objects.pop(); },
      onObjectProperty(key) {
        requireInput(!objects.at(-1).has(key), 'Duplicate property');
        objects.at(-1).add(key);
      },
    }, settings);
    const errors = [];
    const tree = parseTree(source, errors, settings);
    const value = tree && getNodeValue(tree);
    requireInput(!errors.length && isTable(value), 'Invalid object');
    return value;
  } catch {
    throw new Error('Invalid syntax, root or duplicate property in ' + file);
  }
}

function readPolicy(root) {
  const path = join(root, '.claude', 'data-residency.json');
  let source;
  try {
    source = readFileSync(path, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return { default: 'eu', d1: {} };
    throw error;
  }
  const policy = decode('data-residency.json', source);
  requireInput([...jurisdictions, 'skip'].includes(policy.default), 'Invalid project default');
  if (policy.d1 === undefined) policy.d1 = {};
  requireInput(isTable(policy.d1) && Object.entries(policy.d1).every(([id, value]) =>
    nonblank(id) && [...jurisdictions, 'fedramp'].includes(value)), 'Invalid D1 inventory');
  return policy;
}

function inspect(config, required, inventory) {
  const issues = [];
  let bindings = 0;
  const env = config.env === undefined ? {} : config.env;
  requireInput(isTable(env), 'Invalid env');
  for (const [environment, scope] of [[null, config], ...Object.entries(env)]) {
    requireInput(isTable(scope) && (environment === null || nonblank(environment)), 'Invalid environment');
    const seen = new Set();
    for (const type of ['d1_databases', 'r2_buckets']) {
      const entries = scope[type] === undefined ? [] : scope[type];
      requireInput(Array.isArray(entries), 'Invalid ' + type);
      for (const [index, entry] of entries.entries()) {
        requireInput(isTable(entry) && nonblank(entry.binding) && !seen.has(entry.binding), 'Invalid or duplicate binding');
        seen.add(entry.binding);
        bindings++;
        function issue(id, found, target, label) {
          issues.push({ id, binding: entry.binding, type, environment, index, required, found, target, label });
        }
        if (type === 'r2_buckets') {
          requireInput(entry.bucket_name === undefined || nonblank(entry.bucket_name), 'Invalid bucket name');
          if (entry.jurisdiction === undefined) issue('missing-jurisdiction', null, 'jurisdiction', 'Missing R2 jurisdiction');
          else {
            requireInput(nonblank(entry.jurisdiction), 'Invalid R2 jurisdiction');
            if (entry.jurisdiction !== required) issue('wrong-jurisdiction', entry.jurisdiction, 'jurisdiction', 'R2 jurisdiction differs');
          }
          continue;
        }
        // D1 jurisdiction belongs to the provisioned database, not this binding.
        for (const target of ['database_id', 'preview_database_id']) {
          const id = entry[target];
          if (target === 'preview_database_id' && id === undefined) continue;
          requireInput(id === undefined || nonblank(id), 'Invalid ' + target);
          const found = id && Object.hasOwn(inventory, id) ? inventory[id] : null;
          if (!found) issue('unverified-d1', null, target, 'Record D1 jurisdiction by database ID');
          else if (found !== required) issue('wrong-jurisdiction', found, target, 'Recorded D1 jurisdiction differs');
        }
      }
    }
  }
  return { bindings, issues };
}

// Support only plain array headers. Reparse before admitting any insertion,
// including when header-like text occurs inside a multiline string.
function plan(source, issues) {
  const edits = [];
  const expected = parseToml(source);
  const headers = [...source.matchAll(/^[ \t]*\[\[[ \t]*(?:env\.([\w-]+)\.)?r2_buckets[ \t]*\]\][ \t]*(?:#[^\r\n]*)?(\r?\n|$)/gm)];
  for (const issue of issues) {
    if (issue.id !== 'missing-jurisdiction') continue;
    const scope = issue.environment === null ? expected : expected.env[issue.environment];
    const matches = headers.filter(header => (header[1] ?? null) === issue.environment);
    if (matches.length !== scope.r2_buckets.length) continue;
    const header = matches[issue.index];
    if (!header[2] || !nonblank(scope.r2_buckets[issue.index].bucket_name)) continue;
    scope.r2_buckets[issue.index].jurisdiction = issue.required;
    edits.push({ issue, offset: header.index + header[0].length, newline: header[2] });
  }
  let updated = source;
  for (const edit of edits.sort((a, b) => b.offset - a.offset)) {
    updated = updated.slice(0, edit.offset) + 'jurisdiction = "' + edit.issue.required + '"' + edit.newline + updated.slice(edit.offset);
  }
  requireInput(isDeepStrictEqual(parseToml(updated), expected), 'Cannot verify the proposed TOML edits');
  return { updated, edits };
}

async function approve(args, count, required) {
  if (ci) return Boolean(args.jurisdiction);
  const reader = createInterface({ input: process.stdin, output: process.stderr });
  try {
    console.error('Insert ' + required + ' for ' + count + ' R2 binding(s)? [y/N]');
    for await (const line of reader) return /^y$/i.test(line.trim());
    return false;
  } finally {
    reader.close();
  }
}

async function main() {
  const args = options();
  const root = args.root ?? process.cwd();
  const policy = readPolicy(root);
  const required = args.jurisdiction ?? policy.default;
  if (required === 'skip') {
    report({ status: 'skipped', reason: 'Explicit policy opt-out' }, 'Skipped by project policy');
    return 0;
  }
  const files = ['wrangler.toml', 'wrangler.jsonc', 'wrangler.json'].filter(file => existsSync(join(root, file)));
  requireInput(files.length === 1, 'Expected exactly one Wrangler configuration');
  const [file] = files;
  const path = join(root, file);
  const source = readFileSync(path, 'utf8');
  const config = decode(file, source);
  let result = inspect(config, required, policy.d1);
  let fixed = 0;
  if (file.endsWith('.toml') && (args.fix || args['dry-run'])) {
    const { updated, edits } = plan(source, result.issues);
    if (args['dry-run']) {
      for (const { issue } of edits) report({ ...issue, file, action: 'dry-run-would-fix' }, 'Would add R2 jurisdiction to ' + issue.binding);
    } else if (edits.length && await approve(args, edits.length, required)) {
      requireInput(lstatSync(path).isFile() && readFileSync(path, 'utf8') === source, 'Configuration changed or is a symlink');
      writeFileSync(path, updated, 'utf8');
      const saved = readFileSync(path, 'utf8');
      requireInput(saved === updated, 'Failed to verify saved configuration');
      result = inspect(decode(file, saved), required, policy.d1);
      fixed = edits.length;
    }
  }
  for (const issue of result.issues) {
    const location = [issue.environment ?? 'root', issue.type, issue.index, issue.binding, issue.target].join('/');
    report({ status: 'violation', file, ...issue }, location + ' ' + issue.label + ' (expected ' + required + ')');
  }
  const violations = result.issues.length;
  const status = violations ? 'fail' : fixed ? 'fixed' : 'pass';
  report({ status, file, bindings: result.bindings, required, jurisdiction: required, violations, bindings_fixed: fixed, scope: 'local-declarations' },
    status + ' for ' + result.bindings + ' local binding(s), ' + violations + ' finding(s), ' + fixed + ' edit(s)');
  return violations ? 1 : 0;
}

try {
  process.exitCode = await main();
} catch (error) {
  report({ status: 'error', reason: error.message }, error.message);
  process.exitCode = 2;
}

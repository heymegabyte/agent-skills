#!/usr/bin/env node
/**
 * Check optional priority declarations using the installed router's YAML loader.
 * Usage: node bin/check-priority-format.mjs [--root DIR] [--json] [--ci]
 * Report mode lists findings. CI returns 1 for invalid declarations.
 * Invalid invocations and incomplete scans always return 2.
 */
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { scanCatalog } from './lib/audit-catalog.mjs';

function main() {
  const { values } = parseArgs({
    options: { root: { type: 'string' }, json: { type: 'boolean' }, ci: { type: 'boolean' } },
  });
  const root = values.root ?? resolve(import.meta.dirname, '..');
  const entries = scanCatalog(root, { priorityOnly: true });
  const violations = [];
  let checked = 0;
  for (const { file, raw, valid, invalid } of entries) {
    if (!invalid && raw === undefined) continue;
    checked++;
    if (invalid || !valid) {
      violations.push({ file, raw: invalid ? '<invalid routing metadata>' : raw });
    }
  }
  const summary = { checked, bad: violations.length };
  if (values.json) {
    console.log(JSON.stringify({ summary, violations }, null, 2));
  } else {
    console.log('=== priority-format (positive YAML integers) ===');
    console.log('Checked', checked, '· Invalid', violations.length);
    for (const { file, raw } of violations) {
      console.error(JSON.stringify(file), 'priority or routing metadata:', JSON.stringify(raw));
    }
  }
  if (values.ci && violations.length) process.exitCode = 1;
}

try {
  main();
} catch (error) {
  console.error('Priority check failed:', error.message);
  process.exitCode = 2;
}

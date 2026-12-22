#!/usr/bin/env node
/** Run the same catalog check in the checkout and the unpacked npm archive. */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--files')) {
  console.error('Usage: node scripts/validate-packs.mjs [--files]');
  process.exit(2);
}
const root = fileURLToPath(new URL('../', import.meta.url));
const result = spawnSync('python3', ['-B', 'bin/lib/pack_contract.py', 'verify'], {
  cwd: root, encoding: 'utf8',
});
if (result.status !== 0) {
  console.error(result.stderr || result.error?.message || 'Pack check failed');
  process.exit(1);
}
const report = JSON.parse(result.stdout);
for (const warning of report.warnings) console.error('Pack warning:', warning);
if (args[0] === '--files') {
  console.log(JSON.stringify(report.files));
} else {
  const status = report.warnings.length ? 'pack review needed' : '✓ pack integrity clean';
  console.log(`${status} — ${report.packs} packs, ${report.rules} rules, ${report.skills} skill dirs, ${report.warnings.length} warnings`);
}

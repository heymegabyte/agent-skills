#!/usr/bin/env node
/**
 * Report exact trigger phrases shared across rules, root skills and portable skills.
 * Shared phrases can be intentional. This audit checks declarations only.
 * Requires Python 3 and the router's PyYAML dependency.
 *
 * node bin/audit-trigger-collisions.mjs [--root DIR] [--json] [--ci]
 * Exit 1 for exact overlaps in CI, 2 for invalid inputs or incomplete scans.
 */
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { scanCatalog } from './lib/audit-catalog.mjs';

function audit(entries) {
  const index = new Map();
  let filesWithTriggers = 0;
  for (const { file, invalid, triggers } of entries) {
    if (invalid) throw new Error('Invalid routing metadata in ' + file);
    if (!triggers?.length) continue;
    filesWithTriggers++;
    for (const phrase of triggers) {
      // Keep the original audit contract. Internal whitespace and punctuation matter.
      const trigger = phrase.trim().toLowerCase();
      if (!index.has(trigger)) index.set(trigger, new Set());
      index.get(trigger).add(file);
    }
  }

  const collisions = [];
  for (const [trigger, files] of index) {
    if (files.size > 1) {
      collisions.push({ trigger, files: [...files].sort(), confidence: 'HIGH' });
    }
  }
  // Use the same code-unit order across locales.
  collisions.sort((a, b) => b.files.length - a.files.length ||
    Number(a.trigger > b.trigger) - Number(a.trigger < b.trigger));
  const summary = {
    filesDiscovered: entries.length,
    filesWithTriggers,
    distinctTriggers: index.size,
    collisionCount: collisions.length,
    highCollisions: collisions.length,
  };
  return { summary, collisions };
}

function printHuman({ summary, collisions }) {
  console.log('=== audit-trigger-collisions ===');
  console.log('Files discovered', summary.filesDiscovered);
  console.log('Files with triggers', summary.filesWithTriggers);
  console.log('Distinct triggers', summary.distinctTriggers);
  console.log('Collisions', summary.collisionCount);
  if (!collisions.length) console.log('No shared exact trigger phrases found.');
  for (const { trigger, confidence, files } of collisions) {
    console.log('\nTrigger', JSON.stringify(trigger), '[' + confidence + ']');
    console.log('Files (' + files.length + ')');
    for (const file of files) console.log('  - ' + file);
  }
}

try {
  const { values } = parseArgs({ options: {
    root: { type: 'string' }, ci: { type: 'boolean' }, json: { type: 'boolean' },
  } });
  if (values.root !== undefined && !values.root.trim()) throw new Error('Expected a catalog directory');
  const root = values.root === undefined ? dirname(import.meta.dirname) : resolve(values.root);
  const report = audit(scanCatalog(root, { triggersOnly: true }));
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else printHuman(report);
  if (values.ci && report.summary.highCollisions) process.exitCode = 1;
} catch (error) {
  console.error('Trigger audit failed:', error.message);
  process.exitCode = 2;
}

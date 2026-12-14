#!/usr/bin/env node
/**
 * Audit visible wiki links in rules, commands and numbered SKILL.md files.
 * Run node bin/audit-crosslinks.mjs [--json] [--ci].
 * Check the target before any #heading or |label. Headings are not validated.
 * CI returns 1 for broken links. Operational errors always return 2.
 */
import { parseArgs } from 'node:util';
import { catalog, links } from './lib/crosslinks.mjs';

function audit() {
  const { files, resolve } = catalog();
  const broken = [];
  let totalLinks = 0;
  for (const file of files) {
    for (const { line, slug } of links(file)) {
      totalLinks++;
      if (!resolve(slug)) broken.push({ file, line, slug, confidence: 'HIGH' });
    }
  }
  const distinctBrokenSlugs = [...new Set(broken.map(hit => hit.slug))].sort();
  const summary = {
    filesScanned: files.length, totalLinks, brokenCount: broken.length,
    distinctBrokenSlugCount: distinctBrokenSlugs.length, distinctBrokenSlugs,
  };
  return { summary, broken };
}

function human({ summary, broken }) {
  console.log('\n=== Cross-Link Audit ===\n');
  if (!broken.length) console.log('  ✓ No broken links found.');
  let current;
  const references = new Map();
  for (const { file, line, slug } of broken) {
    if (file !== current) console.log('  ' + file);
    current = file;
    console.log(`    HIGH    L${line}  [[${slug}]]`);
    if (!references.has(slug)) references.set(slug, []);
    references.get(slug).push(file + ':' + line);
  }
  if (references.size) console.log('\n--- Distinct broken slugs ---');
  for (const slug of summary.distinctBrokenSlugs) {
    const refs = references.get(slug);
    console.log(`  [[${slug}]]  missing  (${refs.length} reference${refs.length === 1 ? '' : 's'})`);
    for (const ref of refs.slice(0, 5)) console.log('    ↳ ' + ref);
    if (refs.length > 5) console.log(`    ↳ … and ${refs.length - 5} more`);
  }
  console.log('\n=== Summary ===');
  console.log(`  Files scanned  : ${summary.filesScanned}`);
  console.log(`  Total links    : ${summary.totalLinks}`);
  console.log(`  Broken links   : ${summary.brokenCount}  (HIGH — distinct slugs: ${references.size})`);
}

try {
  const { values } = parseArgs({ options: { json: { type: 'boolean' }, ci: { type: 'boolean' } } });
  const report = audit();
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else human(report);
  if (values.ci && report.broken.length) process.exitCode = 1;
} catch (error) {
  console.error('Cross-link audit failed', error.message);
  process.exitCode = 2;
}

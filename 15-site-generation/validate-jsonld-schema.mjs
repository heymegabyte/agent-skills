#!/usr/bin/env node
// validate-jsonld-schema.mjs — JSON-LD structured-data integrity gate
// Require typed JSON-LD on each public page.
// The root noindex fallback is exempt.
// Usage: node validate-jsonld-schema.mjs <build-dir>
// Exit 0 = pass, exit 1 = fail.

import { readFileSync, existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import {
  buildFiles,
  checkStructuredData,
  inspectDocument,
  isOfflineFallback,
} from './_offline-document.mjs';

const BUILD = resolve(process.argv[2] || '.');
const DIST = existsSync(join(BUILD, 'dist')) ? join(BUILD, 'dist') : BUILD;

if (!existsSync(DIST)) {
  console.error(`[validate-jsonld-schema] dist dir not found: ${DIST}`);
  process.exit(1);
}

const failures = [];
const warnings = [];

const seenTypes = new Set();
const htmlFiles = buildFiles(DIST).filter(
  (file) => file.toLowerCase().endsWith('.html') && !isOfflineFallback(DIST, file),
);

if (!htmlFiles.length) {
  console.error('[validate-jsonld-schema] no public HTML files in dist');
  process.exit(1);
}

for (const file of htmlFiles) {
  const { blocks } = inspectDocument(readFileSync(file, 'utf8'));
  const types = checkStructuredData(blocks, relative(DIST, file), failures, warnings);
  for (const type of types) seenTypes.add(type);
}

if (warnings.length) {
  console.warn(`\n[validate-jsonld-schema] ${warnings.length} warnings:`);
  warnings.slice(0, 30).forEach((w) => console.warn(`  ⚠ ${w}`));
}
if (failures.length) {
  console.error(`\n[validate-jsonld-schema] ${failures.length} failures:`);
  failures.forEach((f) => console.error(`  ✗ ${f}`));
  console.error('\n[validate-jsonld-schema] BUILD GATE FAILED');
  process.exit(1);
}
console.log(
  `[validate-jsonld-schema] ✓ ${htmlFiles.length} pages, types found: ${[...seenTypes].sort().join(', ')}.`,
);

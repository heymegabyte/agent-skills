#!/usr/bin/env node
// Usage: node validate-internal-links.mjs <dist-dir> [routes-manifest.json]
// Checks local static destinations and optional application routes. Verify live redirects separately.
import { readFileSync, statSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { buildFiles, inspectDocument } from './_offline-document.mjs';

const DIST = resolve(process.argv[2] || 'dist');
const origin = 'https://static.invalid';
const files = statSync(DIST, { throwIfNoEntry: false })?.isDirectory() ? buildFiles(DIST) : [];
const htmlFiles = files.filter((file) => /\.html$/i.test(file));
if (!htmlFiles.length) {
  console.error('[validate-internal-links] no HTML files in ' + DIST);
  process.exit(1);
}
const assetPath = (file) =>
  '/' +
  relative(DIST, file)
    .split('\\')
    .map((part) => part.split('/').map(encodeURIComponent).join('/'))
    .join('/');
const pagePath = (file) =>
  assetPath(file)
    .replace(/\/index\.html$/i, '/')
    .replace(/\.html$/i, '');
const normalize = (path) => path.replace(/\/$/, '') || '/';
const knownRoutes = new Set(htmlFiles.map((file) => normalize(pagePath(file))));
const assets = new Set(files.map(assetPath));
if (process.argv[3]) {
  try {
    const { routes } = JSON.parse(readFileSync(process.argv[3], 'utf8'));
    if (!Array.isArray(routes) || !routes.length) throw Error('expected a nonempty routes array');
    for (const item of routes) {
      const path = typeof item === 'string' ? item : item?.path;
      if (
        typeof path !== 'string' ||
        !path.startsWith('/') ||
        path.startsWith('//') ||
        /[?#\\]/.test(path)
      )
        throw Error('expected absolute route paths');
      knownRoutes.add(normalize(new URL(path, origin).pathname));
    }
  } catch (err) {
    console.error('[validate-internal-links] invalid manifest: ' + err.message);
    process.exit(1);
  }
}
const failures = [];
const warnings = [];
for (const file of htmlFiles) {
  const rel = relative(DIST, file);
  const { links, base, head } = inspectDocument(readFileSync(file, 'utf8'));
  let site = origin;
  const canonical = head.get('link:canonical');
  if (canonical) {
    try {
      const target = new URL(canonical, origin);
      if (!['https:', 'http:'].includes(target.protocol)) throw Error();
      site = target.origin;
    } catch {
      failures.push(rel + ': invalid canonical URL');
    }
  }
  let page = new URL(pagePath(file), site);
  try {
    if (base !== undefined) page = new URL(base, page);
  } catch {
    failures.push(rel + ': invalid base URL');
  }
  let internalCount = 0;
  let outboundCount = 0;
  for (const { href, anchor } of links) {
    let url;
    try {
      url = new URL(href, page);
    } catch {
      failures.push(rel + ': invalid link ' + href);
      continue;
    }
    if (!['http:', 'https:'].includes(url.protocol)) continue;
    if (url.origin === site) {
      internalCount++;
      const path = url.pathname;
      if (!assets.has(path) && !knownRoutes.has(normalize(path)))
        failures.push(rel + ': dangling internal link "' + href + '"');
    } else outboundCount++;
    if (/^(click here|learn more|read more|here|more)$/i.test(anchor))
      warnings.push(rel + ': use descriptive anchor text instead of ' + anchor);
  }
  if (internalCount < 2) {
    warnings.push(
      `${rel}: only ${internalCount} internal links (rules/always.md requires ≥2 per page)`,
    );
  }
  if (outboundCount < 1) {
    warnings.push(`${rel}: 0 outbound links (rules/always.md requires ≥1 per page)`);
  }
}

if (warnings.length) {
  console.warn(`\n[validate-internal-links] ${warnings.length} warnings:`);
  warnings.slice(0, 30).forEach((w) => console.warn(`  ⚠ ${w}`));
}
if (failures.length) {
  console.error(`\n[validate-internal-links] ${failures.length} failures:`);
  failures.slice(0, 50).forEach((f) => console.error(`  ✗ ${f}`));
  console.error('\n[validate-internal-links] BUILD GATE FAILED');
  process.exit(1);
}
console.log(
  `[validate-internal-links] ✓ ${htmlFiles.length} routes, ${knownRoutes.size} known routes, no dangling internal links.`,
);

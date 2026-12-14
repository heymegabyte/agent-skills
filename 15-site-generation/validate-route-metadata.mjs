#!/usr/bin/env node
// validate-route-metadata.mjs — per-route SEO/OG/Twitter/JSON-LD/PWA meta gate
// Enforces: 09-brand-and-content-system/per-route-metadata.md + rules/quality-metrics.md SEO strict block.
// Verifies (per public HTML page): title 50-60 chars, meta description 120-156 chars,
//   canonical, robots, theme-color, application-name, apple-mobile-web-app-title (≤12),
//   manifest link, ≥1 icon link, apple-touch-icon link, og:type/title/description/url/
//   site_name/locale/image/image:secure_url/image:width/image:height/image:type/image:alt,
//   twitter:card/title/description/image/image:alt, ≥1 JSON-LD block.
// Uniqueness: title + meta-desc + og:title + og:description + twitter:title +
//   twitter:description must be unique across all routes (case-insensitive,
//   whitespace-normalized hash). Two routes sharing identical hash = build fail.
// Usage: node validate-route-metadata.mjs <dist-dir>
// Exit 0 = pass, exit 1 = fail.

import { readFileSync, existsSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import {
  buildFiles,
  checkStructuredData,
  inspectDocument,
  isOfflineFallback,
} from './_offline-document.mjs';

const DIST = resolve(process.argv[2] || 'dist');
if (!existsSync(DIST)) {
  console.error(`[validate-route-metadata] dist dir not found: ${DIST}`);
  process.exit(1);
}

const required = [
  'title',
  'link:canonical',
  'link:manifest',
  'link:icon',
  'link:apple-touch-icon',
  ...'description robots theme-color application-name apple-mobile-web-app-title apple-mobile-web-app-capable mobile-web-app-capable og:type og:title og:description og:url og:site_name og:locale og:image og:image:secure_url og:image:width og:image:height og:image:type og:image:alt twitter:card twitter:title twitter:description twitter:image twitter:image:alt'
    .split(' ')
    .map((key) => 'meta:' + key),
];
const expected = new Map([
  ['apple-mobile-web-app-capable', 'yes'],
  ['mobile-web-app-capable', 'yes'],
  ['og:image:width', '1200'],
  ['og:image:height', '630'],
  ['twitter:card', 'summary_large_image'],
]);

function normalize(s) {
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

const failures = [];
const htmlFiles = buildFiles(DIST).filter(
  (file) => file.toLowerCase().endsWith('.html') && !isOfflineFallback(DIST, file),
);

if (!htmlFiles.length) {
  console.error(`[validate-route-metadata] no public HTML files found under ${DIST}`);
  process.exit(1);
}

const seenTitles = new Map();
const seenDescriptions = new Map();
const seenOgTitles = new Map();
const seenOgDescriptions = new Map();
const seenTwitterTitles = new Map();
const seenTwitterDescriptions = new Map();

for (const file of htmlFiles) {
  const rel = relative(DIST, file);
  const html = readFileSync(file, 'utf8');
  const captured = {};

  const { head, duplicates, blocks } = inspectDocument(html);
  for (const key of duplicates) failures.push(rel + ': duplicate ' + key);
  for (const key of required) {
    const name = key.replace(/^(link|meta):/, '');
    const value = head.get(key);
    if (!value) failures.push(rel + ': missing ' + name);
    else if (expected.has(name) && value.toLowerCase() !== expected.get(name))
      failures.push(rel + ': invalid ' + name);
    captured[name] = value;
  }
  checkStructuredData(blocks, rel, failures);

  // Length checks (HARD)
  const title = captured.title?.trim() ?? '';
  if (title && ([...title].length < 50 || [...title].length > 60)) {
    failures.push(`${rel}: title length ${[...title].length} (must be 50-60): "${title}"`);
  }
  const desc = captured.description?.trim() ?? '';
  if (desc && ([...desc].length < 120 || [...desc].length > 156)) {
    failures.push(`${rel}: description length ${[...desc].length} (must be 120-156): "${desc}"`);
  }
  const aTitle = captured['apple-mobile-web-app-title']?.trim() ?? '';
  if (aTitle && [...aTitle].length > 12) {
    failures.push(
      `${rel}: apple-mobile-web-app-title length ${[...aTitle].length} (must be ≤12): "${aTitle}"`,
    );
  }

  // Uniqueness tracking
  const keys = [
    [title, seenTitles, 'title'],
    [desc, seenDescriptions, 'description'],
    [captured['og:title']?.trim(), seenOgTitles, 'og:title'],
    [captured['og:description']?.trim(), seenOgDescriptions, 'og:description'],
    [captured['twitter:title']?.trim(), seenTwitterTitles, 'twitter:title'],
    [captured['twitter:description']?.trim(), seenTwitterDescriptions, 'twitter:description'],
  ];
  for (const [val, map, label] of keys) {
    if (!val) continue;
    const k = normalize(val);
    if (map.has(k)) {
      failures.push(`${rel}: duplicate ${label} (also in ${map.get(k)}): "${val}"`);
    } else {
      map.set(k, rel);
    }
  }
}

if (failures.length) {
  console.error(
    `\n[validate-route-metadata] ${failures.length} failures across ${htmlFiles.length} routes:`,
  );
  failures.forEach((f) => console.error(`  ✗ ${f}`));
  console.error('\n[validate-route-metadata] BUILD GATE FAILED');
  process.exit(1);
}
console.log(
  `[validate-route-metadata] ✓ ${htmlFiles.length} routes, all required fields present, lengths valid, copy unique.`,
);

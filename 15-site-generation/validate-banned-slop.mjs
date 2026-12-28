#!/usr/bin/env node
// node validate-banned-slop.mjs [build-dir]
// Static copy checks from rules/copy-writing.md and rules/citations.md.
// Pair with validate-citations.mjs for bibliography integrity. A nearby marker
// is a review signal. Inspect actual source passages before publishing.
import { lstatSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { buildFiles } from './_offline-document.mjs';
import { inlineCites, readingBlocks } from './_citation-document.mjs';

const MARKETING_SLOP = [
  'limitless', 'revolutionize', 'revolutionary', 'game-changing', 'cutting-edge', 'next-generation',
  'world-class', 'best-in-class', 'turnkey', 'synergy', 'disrupt', 'seamless', 'robust',
  'scalable', 'leverage', 'utilize', 'facilitate', 'innovative', 'state-of-the-art', 'paradigm',
  'holistic', 'harness', 'foster', 'bolster', 'spearhead', 'delve', 'tapestry', 'landscape',
  'ecosystem', 'streamline', 'cornerstone', 'pivotal', 'myriad', 'plethora',
  'supercharge', 'unleash', 'boundless',
];

const UNSOURCED_AUTHORITY = [
  'studies show', 'research suggests', 'most users', 'many', 'some', 'industry-leading', 'trusted by', 'proven',
  'widely-recognized', 'leading provider', 'cutting-edge research', 'recent studies', 'experts agree',
  'countless', 'numerous', 'often', 'typically', 'generally',
];

// Context-dependent terms such as "unlock" may describe literal UI actions.
const REVIEW_TERMS = ['transform', 'unlock', 'empower', 'redefine', 'reimagine', 'elevate', 'transcend'];
const groups = [
  ['banned marketing-slop word', MARKETING_SLOP],
  ['banned unsourced-authority phrase', UNSOURCED_AUTHORITY],
  ['check literal usage', REVIEW_TERMS],
].map(([reason, phrases]) => ({
  reason,
  pattern: new RegExp('(?<![\\p{L}\\p{N}_])(?:' + phrases.join('|') + ')(?![\\p{L}\\p{N}_])', 'giu'),
  review: phrases === REVIEW_TERMS,
}));

function longForm(file) {
  const parts = file.toLowerCase().replace(/\.html$/, '').split(sep);
  if (/^[a-z]{2,3}(?:-[a-z\d]{2,8})*$/.test(parts[0]) && parts.length > 1) parts.shift();
  return ['blog', 'research', 'about', 'financials', 'annual-report', 'press', 'sources'].includes(parts[0]);
}

const quantity = /(?<![\p{L}\p{N}_])(?:\$\s*\d[\d,]*(?:\.\d+)?[mbk]?\b|\d[\d,]*(?:\.\d+)?(?:\s*%|[x×]\s+(?:faster|more|times|less)\b|\+?\s+(?:users|customers|clients|members|patients)\b)|since\s+\d{4}\b)/giu;

function inspect(html, file, issues) {
  const { body, references, ids } = readingBlocks(html);
  const targets = new Set(references.flatMap(ref => ref.ids));
  const gated = longForm(file);
  for (const { text, markers } of body) {
    const copy = text.replace(/[‐‑]/g, '-');
    for (const { reason, pattern, review } of groups) {
      const hits = new Set(Array.from(copy.matchAll(pattern), m => m[0].toLowerCase()));
      for (const phrase of hits) {
        const out = review ? issues.warnings : issues.failures;
        out.push(file + ': ' + reason + ' "' + phrase + '"');
      }
    }
    if (!gated) continue;
    const positions = inlineCites(text).map(cite => cite.index);
    for (const marker of markers) {
      if (ids.get(marker.id) === 1 && targets.has(marker.id)) positions.push(marker.index);
    }
    for (const claim of text.matchAll(quantity)) {
      if (positions.some(pos => pos >= claim.index - 200 && pos <= claim.index + claim[0].length + 200)) continue;
      issues.failures.push(file + ': unsourced quantitative claim "' + claim[0] + '" needs a nearby citation in the same block');
    }
  }
}

function main() {
  if (process.argv.length > 3 || process.argv[2]?.startsWith('-')) throw Error('Usage: node validate-banned-slop.mjs [build-dir]');
  const root = resolve(process.argv[2] || '.');
  const dist = lstatSync(join(root, 'dist'), { throwIfNoEntry: false }) ? join(root, 'dist') : root;
  if (!lstatSync(dist, { throwIfNoEntry: false })?.isDirectory()) throw Error('Expected a build directory');
  const files = buildFiles(dist).filter(file => /\.html$/i.test(file)).sort();
  if (!files.length) throw Error('No HTML files in build directory');
  const issues = { failures: [], warnings: [] };
  for (const file of files) inspect(readFileSync(file, 'utf8'), relative(dist, file), issues);
  for (const [kind, list] of Object.entries(issues)) {
    if (!list.length) continue;
    console.error('[validate-banned-slop] ' + list.length + ' ' + kind);
    for (const issue of list.slice(0, 50)) console.error('  ' + issue);
    if (list.length > 50) console.error('  ...+' + (list.length - 50) + ' more');
  }
  if (issues.failures.length) throw Error('BUILD GATE FAILED — see rules/copy-writing.md and rules/citations.md');
  console.log('[validate-banned-slop] ' + files.length + ' pages checked for copy and long-form citation signals.');
}

try { main(); }
catch (error) {
  console.error('[validate-banned-slop] ' + error.message);
  process.exitCode = 1;
}

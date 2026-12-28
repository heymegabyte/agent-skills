#!/usr/bin/env node
// node validate-citations.mjs [build-dir]
// Check static APA author/date references and local citation IDs on each page.
// A supplied _citations.json is checked for linked IDs. The copy gate checks
// numeric signals. Factual support and independence of sources need human review.
import { lstatSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { authorKey, inlineCites, readingBlocks } from './_citation-document.mjs';
import { buildFiles } from './_offline-document.mjs';

function bibliography(root) {
  const file = join(root, '_citations.json');
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return;
  if (!stat.isFile()) throw Error('Expected a regular _citations.json');
  let entries;
  try { entries = JSON.parse(readFileSync(file, 'utf8')); }
  catch { throw Error('Cannot parse _citations.json'); }
  if (!entries || Array.isArray(entries) || typeof entries !== 'object') throw Error('Expected _citations.json keyed by refId');
  return entries;
}

function referenceKey(text) {
  const match = /^(?:\[?\d+\]?[.)]?\s+)?(.+?)\s*\((\d{4}[a-z]?)(?:,\s*[^()]+)?\)\./u.exec(text);
  if (!match) return;
  const names = match[1];
  const authors = names.split(/,\s*(?:\p{Lu}\.\s*)+[,]?\s*(?:&\s*)?/u).filter(Boolean);
  return authorKey(authors.map(a => a.replace(/\.$/, '')), match[2]);
}

function checkManifest(entries, id, key) {
  if (!entries) return true;
  if (!Object.hasOwn(entries, id)) return false;
  const entry = entries[id];
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
  if (entry.apa_formatted !== undefined && (typeof entry.apa_formatted !== 'string' || referenceKey(entry.apa_formatted) !== key)) return false;
  if (!Array.isArray(entry.authors) || !entry.authors.length || entry.authors.some(a => typeof a !== 'string' || !a.trim())) return false;
  return authorKey(entry.authors.map(a => a.split(',')[0].trim()), entry.year) === key;
}

function checkPage(html, file, entries, report) {
  const { body, references, ids } = readingBlocks(html);
  const fail = issue => report.failures.push(file + ': ' + issue);
  const warn = issue => report.warnings.push(file + ': ' + issue);
  const byKey = new Map(), byId = new Map(), used = new Set();
  for (const ref of references) {
    const key = referenceKey(ref.text);
    if (!key) continue;
    report.entries++;
    if (byKey.has(key)) fail('ambiguous reference list entry ' + key);
    byKey.set(key, ref);
    for (const id of ref.ids) byId.set(id, byId.has(id) ? null : key);
    if (!ref.links.some(href => /^https?:\/\//i.test(href)) && !/https?:\/\/\S+|\b10\.\d{4,9}\/\S+/i.test(ref.text)) {
      warn('reference ' + key + ' has no DOI or URL');
    }
  }

  for (const block of body) {
    for (const { label, key } of inlineCites(block.text)) {
      if (!byKey.has(key)) fail('inline citation "' + label + '" has no matching reference list entry');
      used.add(key);
    }
    for (const { id, label } of block.markers) {
      const key = byId.get(id);
      if (ids.get(id) !== 1 || !key) {
        fail('missing or ambiguous reference target #' + id);
        continue;
      }
      if (inlineCites(label).some(cite => cite.key !== key)) fail('citation disagrees with #' + id);
      if (!checkManifest(entries, id, key)) fail('missing or mismatched _citations.json entry for #' + id);
      used.add(key);
    }
  }
  for (const key of byKey.keys()) if (!used.has(key)) warn('orphan reference ' + key);
  for (const key of used) report.keys.add(key);
}

function main() {
  if (process.argv.length > 3 || process.argv[2]?.startsWith('-')) throw Error('Usage: node validate-citations.mjs [build-dir]');
  const root = resolve(process.argv[2] || '.');
  const dist = lstatSync(join(root, 'dist'), { throwIfNoEntry: false }) ? join(root, 'dist') : root;
  if (!lstatSync(dist, { throwIfNoEntry: false })?.isDirectory()) throw Error('Expected a build directory');
  const files = buildFiles(dist).filter(file => /\.html$/i.test(file)).sort();
  if (!files.length) throw Error('No HTML files in build directory');
  const entries = bibliography(basename(dist) === 'dist' ? dirname(dist) : root);
  const report = { warnings: [], failures: [], entries: 0, keys: new Set() };
  for (const file of files) checkPage(readFileSync(file, 'utf8'), relative(dist, file), entries, report);
  for (const [name, issues] of [['warnings', report.warnings], ['failures', report.failures]]) {
    if (!issues.length) continue;
    console.error('[validate-citations] ' + issues.length + ' ' + name);
    for (const issue of issues.slice(0, 30)) console.error('  ' + issue);
    if (issues.length > 30) console.error('  ...+' + (issues.length - 30) + ' more');
  }
  if (report.failures.length) throw Error('BUILD GATE FAILED — see rules/citations.md');
  console.log('[validate-citations] ' + report.keys.size + ' unique inline cites matched to ' + report.entries + ' reference entries across ' + files.length + ' pages.');
}

try { main(); }
catch (error) {
  console.error('[validate-citations] ' + error.message);
  process.exitCode = 1;
}

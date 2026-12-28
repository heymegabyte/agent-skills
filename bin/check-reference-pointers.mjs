#!/usr/bin/env node
/**
 * Validate local reference documents mentioned by rules and skill resources.
 * node bin/check-reference-pointers.mjs [--root DIR] [--ci] [--local-only]
 * --local-only skips remote URLs, including links to the source repository.
 * Broken pointers are advisory unless --ci is set. Incomplete scans exit 2.
 */
import { lstatSync, readFileSync, readdirSync, readlinkSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { parseArgs } from 'node:util';

function inventory(root) {
  const sources = [];
  const targets = new Set();
  const info = file => lstatSync(join(root, file), { throwIfNoEntry: false });
  const entries = dir => readdirSync(join(root, dir), { withFileTypes: true })
    .filter(entry => !entry.name.startsWith('.') && entry.name !== 'node_modules');
  function documents(dir, collect) {
    if (!info(dir)?.isDirectory()) throw Error('Expected a local directory: ' + dir);
    for (const entry of entries(dir)) {
      const file = dir + '/' + entry.name;
      if (entry.isDirectory()) documents(file, collect);
      else if (entry.isSymbolicLink()) throw Error('Unexpected linked resource: ' + file);
      else if (entry.name.endsWith('.md')) {
        if (!entry.isFile()) throw Error('Invalid Markdown file: ' + file);
        collect(file);
      }
    }
  }
  const add = file => sources.push(file);
  if (info('rules')) documents('rules', add);
  if (info('reference')) documents('reference', file => targets.add(file));
  const canonical = new Set();
  for (const entry of entries('')) {
    if (['rules', 'skills', 'reference'].includes(entry.name)) continue;
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
    const manifest = info(entry.name + '/SKILL.md');
    if (!manifest) continue;
    if (!manifest.isFile()) throw Error('Invalid skill entry: ' + entry.name);
    documents(entry.name, add);
    canonical.add(entry.name);
  }
  if (info('skills')) {
    if (!info('skills').isDirectory()) throw Error('Expected a local skills directory');
    for (const entry of entries('skills')) {
      const dir = 'skills/' + entry.name;
      if (entry.isSymbolicLink()) {
        const link = readlinkSync(join(root, dir));
        if (!link.startsWith('../') || !canonical.has(link.slice(3))) throw Error('Invalid alias: ' + dir);
      } else if (entry.isDirectory()) {
        if (!info(dir + '/SKILL.md')?.isFile()) throw Error('Missing portable skill: ' + dir);
        documents(dir, add);
      }
    }
  }
  if (!sources.length) throw Error('No Markdown sources found');
  return { sources: sources.sort(), targets };
}

// Match the repository notation, including inline examples in code spans.
// Consume external URLs as a unit so their path segments never become local links.
const pointer = /(?:https?:)?\/\/[^\s`<>"')]+|(?<![\w./-])(?:~\/\.agentskills\/|(?:\.{1,2}\/)*)reference\/[^\s`<>"'()?#]+?\.md(?![\w/-]|\.\w)/gi;
const own = 'https://github.com/heymegabyte/agent-skills/blob/main/';

function* references(source, text, localOnly) {
  for (const [token] of text.matchAll(pointer)) {
    let path = token;
    if (/^(?:https?:)?\/\//i.test(path)) {
      if (localOnly || !path.startsWith(own + 'reference/')) continue;
      path = path.slice(own.length).split(/[?#]/, 1)[0].replace(/[.,;:]+$/, '');
      if (!path.endsWith('.md')) continue;
    }
    path = path.replace(/^~\/\.agentskills\//, '');
    const prefix = path.slice(0, path.toLowerCase().indexOf('reference/'));
    const name = path.slice(prefix.length + 'reference/'.length);
    if (name === 'x.md') continue;
    let decoded;
    try { decoded = decodeURIComponent(name); } catch { yield { token }; continue; }
    const invalid = decoded.split('/').some(part => !part || part === '.' || part === '..');
    if (invalid || /[\\\u0000-\u001f]/.test(decoded) ||
        (prefix && posix.join(posix.dirname(source), prefix, 'reference') !== 'reference')) {
      yield { token };
    } else {
      yield { token, file: path.slice(prefix.length, prefix.length + 'reference/'.length) + decoded };
    }
  }
}

function inspect(root, localOnly) {
  const { sources, targets } = inventory(root);
  const broken = [];
  const pointed = new Set();
  let total = 0;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (const source of sources) {
    const text = decoder.decode(readFileSync(join(root, source)));
    for (const { token, file } of references(source, text, localOnly)) {
      total++;
      if (file) pointed.add(file);
      if (!targets.has(file)) broken.push({ source, token });
    }
  }
  return { broken, pointed, targets, total };
}

export function requiredReferences(root) {
  const { broken, pointed } = inspect(root, true);
  if (broken.length) {
    const { source, token } = broken[0];
    throw Error('Missing local reference in ' + source + ': ' + token);
  }
  return [...pointed].sort();
}

function audit(root, localOnly) {
  const { broken, pointed, targets, total } = inspect(root, localOnly);
  const files = [...targets].filter(file => posix.basename(file) !== 'README.md').sort();
  const orphans = files.filter(file => !pointed.has(file));
  console.log('=== reference/ pointer integrity ===');
  console.log(`  ${total} pointers · ${pointed.size} unique targets · ${files.length} reference files · ${broken.length} broken · ${orphans.length} orphan`);
  for (const { source, token } of broken) console.error(`  ✗ BROKEN: ${source} → ${token}`);
  for (const file of orphans) console.warn(`  ⚠ orphan: ${file} (no scanned source points to it)`);
  return broken.length;
}

if (import.meta.main) {
  try {
    const { values } = parseArgs({ options: { root: { type: 'string' }, ci: { type: 'boolean' }, 'local-only': { type: 'boolean' } } });
    if (values.root !== undefined && !values.root.trim()) throw Error('Expected a catalog directory');
    if (audit(resolve(values.root ?? dirname(import.meta.dirname)), values['local-only']) && values.ci) process.exitCode = 1;
  } catch (error) {
    console.error('Reference check failed:', error.message);
    process.exitCode = 2;
  }
}

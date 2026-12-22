#!/usr/bin/env node
/** Preview or apply shared loop guidance. Project seeds are copied once.
 * node bin/sync-run-the-loop.mjs --init <project> [--apply]
 * node bin/sync-run-the-loop.mjs --repo <project> [--apply]
 * node bin/sync-run-the-loop.mjs --all [--root <directory>] [--apply]
 * With no selector, scan existing projects under ~/emdash/repositories.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'run-the-loop');
const stat = path => lstatSync(path, { throwIfNoEntry: false });

function options() {
  const { values, tokens } = parseArgs({
    options: {
      repo: { type: 'string' }, init: { type: 'string' }, root: { type: 'string' },
      apply: { type: 'boolean' }, all: { type: 'boolean' },
    },
    tokens: true,
  });
  const names = tokens.filter(token => token.kind === 'option').map(token => token.name);
  if (new Set(names).size !== names.length ||
      names.filter(name => ['all', 'repo', 'init'].includes(name)).length > 1 ||
      ('root' in values && ('init' in values || 'repo' in values))) {
    throw new Error('Choose exactly one scope. Only fleet scans accept --root.');
  }
  for (const key of ['repo', 'init', 'root']) {
    const value = values[key];
    if (value === undefined) continue;
    if (!value.trim()) throw new Error('Empty --' + key);
    if (value === '~' || value.startsWith('~/')) values[key] = join(homedir(), value.slice(1));
  }
  return values;
}

function revision() {
  if (!stat(join(root, '.git'))) return 'unknown';
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return 'unknown';
  }
}

function readPackage() {
  const raw = readFileSync(join(source, 'manifest.json'));
  const manifest = JSON.parse(raw);
  if (manifest.version !== 1 || manifest.targetDir !== '.claude/run-the-loop' ||
      manifest.sharedDir !== '_shared' || manifest.templatesDir !== '_templates') {
    throw new Error('Unexpected loop manifest layout');
  }
  const digest = createHash('sha256').update(raw);
  const seen = new Set();
  const assets = new Map();
  for (const kind of ['shared', 'templates', 'projectOwned']) {
    if (!Array.isArray(manifest[kind]) || !manifest[kind].length) throw new Error('Missing ' + kind);
    for (const name of manifest[kind]) {
      if (typeof name !== 'string' || !/^[\w.-]+\.md$/.test(name) || seen.has(name.toLowerCase())) {
        throw new Error('Invalid or duplicate manifest name: ' + name);
      }
      seen.add(name.toLowerCase());
      if (kind === 'projectOwned') continue;
      const path = join(source, manifest[kind + 'Dir'], name);
      if (!stat(path)?.isFile()) throw new Error('Missing regular source: ' + path);
      const data = readFileSync(path);
      if (!data.toString().trim()) throw new Error('Empty source: ' + path);
      // The shared constitution becomes a sibling of the README after installation.
      const seed = kind === 'templates' && name === 'README.md'
        ? Buffer.from(data.toString('utf8').replace(
            '[operating constitution](../_shared/CONSTITUTION.md)',
            '[operating constitution](./CONSTITUTION.md)',
          ))
        : data;
      assets.set(name, seed);
      digest.update(createHash('sha256').update(data).digest());
    }
  }
  return { manifest, assets, sourceDigest: digest.digest('hex'), masterSha: revision() };
}

function destinations(args, manifest) {
  if (args.init || args.repo) return [args.init || args.repo];
  const base = args.root || join(homedir(), 'emdash', 'repositories');
  return readdirSync(base, { withFileTypes: true }).filter(entry => entry.isDirectory())
    .map(entry => join(base, entry.name)).filter(repo => stat(join(repo, manifest.targetDir))).sort();
}

function plan(repo, init, { manifest, assets }) {
  const target = join(repo, manifest.targetDir);
  for (const dir of [repo, join(repo, '.claude'), target]) {
    const info = stat(dir);
    if (info && !info.isDirectory()) throw new Error('Expected a regular directory: ' + dir);
  }
  const result = { repo, created: false, shared: [], templates: [], project: [] };
  if (!stat(target)) {
    if (!init) return { ...result, skipped: 'No loop directory. Use --init to create it.' };
    result.created = true;
  }
  for (const name of [...assets.keys(), '_SYNCED.json']) {
    const path = join(target, name);
    const info = stat(path);
    if (info && (!info.isFile() || info.nlink !== 1)) throw new Error('Conflicting destination: ' + path);
    if (name === '_SYNCED.json') continue;
    if (manifest.shared.includes(name)) {
      const state = !info ? 'ADD' : assets.get(name).equals(readFileSync(path)) ? 'SAME' : 'UPDATE';
      result.shared.push({ f: name, state });
    } else {
      result.templates.push({ f: name, state: info ? 'KEEP' : 'SEED' });
    }
  }
  result.project = manifest.projectOwned.map(f => ({ f, present: Boolean(stat(join(target, f))) }));
  return result;
}

function apply(result, { manifest, assets, masterSha, sourceDigest }) {
  if (result.skipped) return;
  const target = join(result.repo, manifest.targetDir);
  if (result.created) mkdirSync(target, { recursive: true });
  for (const { f, state } of [...result.shared, ...result.templates]) {
    if (state === 'SAME' || state === 'KEEP') continue;
    writeFileSync(join(target, f), assets.get(f), { flag: state === 'UPDATE' ? 'w' : 'wx' });
  }
  const receipt = {
    syncedFrom: 'agent-skills/run-the-loop/_shared', masterSha, sourceDigest, shared: manifest.shared,
    note: 'Edit the shared source in agent-skills and rerun bin/sync-run-the-loop.mjs.',
  };
  writeFileSync(join(target, '_SYNCED.json'), JSON.stringify(receipt, null, 2) + '\n');
}

function main() {
  const args = options();
  const bundle = readPackage();
  const repos = destinations(args, bundle.manifest);
  if (!repos.length) throw new Error('No targets found. Use --repo or --init with a project path.');
  const results = repos.map(repo => plan(repo, Boolean(args.init), bundle));
  for (const result of results) {
    if (args.apply) apply(result, bundle);
    const updates = [...result.shared, ...result.templates].filter(row => !['KEEP', 'SAME'].includes(row.state));
    console.error(result.repo, result.skipped || updates.map(row => row.state + ' ' + row.f).join(', ') || 'current');
    const missing = result.project.filter(row => !row.present).map(row => row.f);
    if (missing.length) console.error('Missing project files:', missing.join(', '));
  }
  console.error(args.apply ? 'Applied shared updates and missing seeds.' : 'Dry run. Use --apply to write.');
  console.log(JSON.stringify({ mode: args.apply ? 'apply' : 'dry-run', masterSha: bundle.masterSha,
    sourceDigest: bundle.sourceDigest, results }, null, 2));
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

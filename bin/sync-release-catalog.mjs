#!/usr/bin/env node
// Refresh only the managed skill inventories. Keep the release version,
// plugin settings, package exclusions and authored guide sections intact.
import { randomUUID } from 'node:crypto';
import { lstatSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { discoverSkills } from './lib/skill-catalog.mjs';

const args = process.argv.slice(2);
if (args.length !== 1 || !['--check', '--write'].includes(args[0])) {
  console.error('Usage: node bin/sync-release-catalog.mjs --check | --write');
  process.exit(2);
}
const root = join(import.meta.dirname, '..');
const catalog = discoverSkills(root);
const nested = catalog.filter(({ dir }) => dir.startsWith('skills/'));
const named = catalog.filter(({ dir }) => !/^\d\d-/.test(dir));
const changes = [];
const decoder = new TextDecoder('utf-8', { fatal: true });

function project(file, transform) {
  let path = root;
  const parts = file.split('/');
  for (const [i, part] of parts.entries()) {
    path = join(path, part);
    const stat = lstatSync(path);
    if (i === parts.length - 1 ? !stat.isFile() : !stat.isDirectory()) {
      throw new Error('Unexpected file or link at ' + file);
    }
  }
  const original = decoder.decode(readFileSync(path));
  const content = transform(original);
  if (content !== original) changes.push({ file, path, content });
}

function releasePatterns(patterns) {
  // Limit package expansion to validated, real skill directories. A blanket
  // skills/** would include directory aliases and unreviewed side folders.
  const keep = patterns.filter(pattern => !/^skills\/[a-z0-9-]+\/\*\*$/.test(pattern));
  const index = keep.indexOf('agents/**');
  if (index < 0) throw new Error('Unknown package inventory layout');
  keep.splice(index + 1, 0, ...nested.map(({ dir }) => dir + '/**'));
  return keep;
}

const json = value => JSON.stringify(value, null, 2) + '\n';
project('.claude-plugin/plugin.json', text => {
  const plugin = JSON.parse(text);
  if (!Array.isArray(plugin.skills)) throw new Error('Expected Claude plugin skill paths');
  plugin.skills = catalog.map(({ dir }) => './' + dir);
  return json(plugin);
});
project('package.json', text => {
  const pkg = JSON.parse(text);
  pkg.files = releasePatterns(pkg.files);
  return json(pkg);
});
project('jsr.json', text => {
  const jsr = JSON.parse(text);
  jsr.publish.include = releasePatterns(jsr.publish.include);
  return json(jsr);
});
project('llms.txt', text => {
  const heading = '## Nested release skills\n\n';
  const following = '## Reference Highlights\n';
  const count = /\d+ named skills with \d+ additional references/;
  if (!count.test(text) || !text.includes(following)) throw new Error('Unknown offline index format');
  const references = new Set(named.flatMap(skill => skill.referencePaths)).size;
  const updated = text.replace(count, named.length + ' named skills with ' + references + ' additional references');
  const end = updated.indexOf(following);
  const start = updated.indexOf(heading);
  if (start > end) throw new Error('Expected nested skills before the reference highlights');
  if (start >= 0 && !updated.slice(start + heading.length, end).split('\n').every(line =>
    !line || /^- \[[a-z0-9-]+\]\(skills\/[a-z0-9-]+\/SKILL\.md\)$/.test(line))) {
    throw new Error('Unexpected authored content in nested release index');
  }
  const links = nested.map(({ name, path }) => '- [' + name + '](' + path + ')');
  return updated.slice(0, start < 0 ? end : start) + heading + links.join('\n') + '\n\n' + updated.slice(end);
});

if (args[0] === '--check' && changes.length) {
  console.error('Catalog drift in ' + changes.map(({ file }) => file).join(', ') + '. Run npm run generate:catalog');
  process.exit(1);
}
const pending = new Map();
try {
  for (const { path, content } of changes) {
    const staged = path + '.' + randomUUID();
    writeFileSync(staged, content, { flag: 'wx', mode: lstatSync(path).mode });
    pending.set(staged, path);
  }
  for (const [from, to] of pending) {
    renameSync(from, to);
    pending.delete(from);
  }
} finally {
  for (const staged of pending.keys()) unlinkSync(staged);
}
console.log('Release catalog includes ' + catalog.length + ' distinct skills.');

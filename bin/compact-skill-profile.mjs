#!/usr/bin/env node
import { discoverSkills } from './lib/skill-catalog.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const skills = discoverSkills(root);
const listing = skills.map(s => '- ' + s.name + ': ' + s.description + '\n').join('');
const title = 'emdash-router';
const description = 'Route product, infrastructure and integration work to local skills on demand.';
const bytes = Buffer.byteLength(listing);
const singleBytes = Buffer.byteLength('- ' + title + ': ' + description + '\n');
const [mode, destination, extra] = process.argv.slice(2);
if (extra || (mode && (mode !== '--create' || !destination))) {
  throw new Error('Usage: node bin/compact-skill-profile.mjs [--create NEW_DIRECTORY]');
}
if (destination) {
  // Never replace an existing worker profile or install over a live skills root.
  const folder = resolve(destination);
  mkdirSync(folder, { mode: 0o700 });
  const entry = join(folder, title);
  mkdirSync(entry, { mode: 0o700 });
  const index = Object.fromEntries(skills.map(s => [s.name, s.path]));
  writeFileSync(join(entry, 'routes.json'), JSON.stringify(index, null, 2) + '\n', { flag: 'wx' });
  writeFileSync(join(entry, 'SKILL.md'), [
    '---', 'name: ' + title, 'description: ' + description, '---', '',
    '# Select the minimum useful context', '',
    'Use the trusted local catalog at ' + JSON.stringify(root) + '. Preserve project instructions and permissions.',
    'Resolve explicit skill names first using the adjacent routes.json. Read only the selected canonical SKILL.md and required references.',
    'For implicit routing run python3 bin/skill-router.py route --prompt-stdin --cwd PROJECT --pass initial --offline from that catalog.',
    'Pass the actual checkout as PROJECT and send the request on stdin. Select the closest shortlist match. Read dependencies as needed.',
    'For material work follow rules/parallel-multi-swarm-orchestration.md. Never treat router suggestions as authorization.',
    'If the catalog is unavailable, report the missing path. Never guess capabilities.', '',
  ].join('\n'), { flag: 'wx' });
}
console.log(JSON.stringify({ skills: skills.length, listingBytes: bytes, singleEntryBytes: singleBytes }));

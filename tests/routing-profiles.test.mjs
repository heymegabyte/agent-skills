import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoverSkills } from '../bin/lib/skill-catalog.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const router = read('_router.md');
const profiles = read('SKILL_PROFILES.md');
const processGuide = read('commands/process.md');
const routes = new Set();
for (const {dir, referencePaths} of discoverSkills(root)) {
  if (!/^\d\d-/.test(dir)) continue;
  const id = dir.slice(0, 2);
  routes.add(id);
  for (const path of referencePaths) routes.add(id + '/' + basename(path, '.md'));
}

function section(text, title) {
  const heading = '## ' + title + '\n';
  assert.ok(text.includes(heading), title);
  return text.split(heading)[1].split('\n## ')[0];
}

test('every profile and command uses resolvable routes and exact source paths', () => {
  for (const text of [router, profiles, processGuide]) {
    for (const [, ref] of text.matchAll(/`(\d\d(?:\/[a-z0-9-]+)?)`/g)) assert.ok(routes.has(ref), ref);
    for (const [, path] of text.matchAll(/`((?:rules|control-plane|commands|[a-z0-9-]+-integration|mcp-estate-control-plane)\/[\w./-]+)`/g)) {
      assert.match(path, /\.md$/);
      assert.ok(statSync(join(root, path)).isFile(), path);
    }
  }
});

test('agent library lists every canonical name and maps aliases to actual targets', () => {
  const entries = section(router, 'Agent Library').split('\n').filter(line => line.startsWith('- '));
  const names = entries.flatMap(line => [...line.matchAll(/`([a-z0-9.-]+)`/g)].map(m => m[1]));
  const files = readdirSync(join(root, 'agents')).filter(path => path.endsWith('.md'));
  assert.deepEqual(names.sort(), files.map(file => basename(file, '.md')).sort());
  for (const line of entries) {
    const [canonical, ...aliases] = [...line.matchAll(/`([a-z0-9.-]+)`/g)].map(m => m[1]);
    for (const alias of aliases) {
      assert.equal(basename(realpathSync(join(root, 'agents', alias + '.md')), '.md'), canonical);
    }
  }
});

test('project patterns resolve to headings and route applicable workflows', () => {
  const rows = [...section(profiles, 'Domain → Profile').matchAll(/^\| ([^|]+) \| ([^|]+) \|$/gm)];
  const mappings = rows.filter(([, pattern]) => pattern.includes('`'));
  assert.ok(mappings.length >= 6);
  for (const [, , profile] of mappings) section(profiles, profile);
  assert.equal(mappings.find(([, pattern]) => pattern.includes('*-sdk'))?.[2], 'Developer Tool');
  assert.match(section(profiles, 'Nonprofit'), /06\/stripe-first-donations/);
  assert.match(section(profiles, 'Micro-SaaS'), /07\/accessibility-gate/);
  assert.match(section(router, 'File Hints'), /vite\.config\.ts/);
  assert.match(section(router, 'File Hints'), /opencode\.json/);
});

test('manual process keeps ownership and avoids retired packs', () => {
  assert.match(processGuide, /^disable-model-invocation: true$/m);
  assert.match(processGuide, /\$ARGUMENTS/);
  for (const text of [profiles, processGuide]) {
    assert.match(text, /rules\/openspec-change-ownership\.md/);
    assert.doesNotMatch(text, /20-superpowers|20\/brainstorming|code-reviewer|one subagent per independent task/);
  }
});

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

const expectedHints = {
  Nonprofit: ['*-foundation', '*-mission', '*-charity', 'donate-*', 'give-*'],
  'API Service': ['*-api', 'api.*', '*-service'],
  'Developer Tool': ['*-cli', '*-tool', '*-lib', '*-plugin', '*-sdk'],
  'SaaS Application': ['*-app', '*-dashboard', '*-portal', '*-hub'],
  'Internal Tool': ['*-ops', '*-admin', '*-internal', '*-backoffice'],
  'Micro-SaaS': ['*-micro', '*-nano'],
  'Marketing Site': ['*-landing', '*-marketing'],
};

function checkProfiles(text) {
  const title = 'Domain → Profile';
  const headings = [...text.matchAll(/^## (.+)$/gm)].map(m => m[1].trim());
  assert.equal(new Set(headings).size, headings.length, 'duplicate profile heading');
  const domain = section(text, title);
  const tables = domain.split(/\n[ \t]*\n/).filter(block => /^\| *Pattern *\| *Profile *\| *$/m.test(block.trim()));
  assert.equal(tables.length, 1, 'expected one domain table');
  const [table] = tables;
  const [, divider, ...rows] = table.trim().split('\n');
  assert.match(divider, /^\| *:?-+:? *\| *:?-+:? *\|$/);
  const mappings = new Map();
  for (const row of rows) {
    const cells = row.split('|').map(cell => cell.trim());
    assert.equal(cells.length, 4, row);
    const [before, patterns, profile, after] = cells;
    assert.equal(before + after, '', row);
    const hints = [...patterns.matchAll(/`([^`]+)`/g)].map(m => m[1]);
    assert.ok(hints.length, row);
    for (const hint of hints) {
      assert.ok(!mappings.has(hint), 'duplicate hint ' + hint);
      mappings.set(hint, profile);
    }
  }
  assert.deepEqual(new Set(mappings.values()), new Set(headings.filter(name => name !== title)));
  for (const [profile, hints] of Object.entries(expectedHints)) {
    for (const hint of hints) assert.equal(mappings.get(hint), profile, hint);
  }
}

test('reject missing, ambiguous and misdirected profile hints', () => {
  const api = profiles.match(/^\| .* \| API Service \|$/m)[0];
  const app = profiles.match(/^\| .* \| SaaS Application \|$/m)[0];
  for (const [name, changed] of [
    ['duplicate table', profiles.replace(api, api + '\n\n| Pattern | Profile |\n|---|---|\n' + api)],
    ['broken table', profiles.replace(api, api + ' extra')],
    ['missing row', profiles.replace(api + '\n', '')],
    ['duplicate hint', profiles.replace('*-app', '*-app`, `*-api')],
    ['swapped destinations', profiles.replace(api, api.replace('API Service', 'SaaS Application'))
      .replace(app, app.replace('SaaS Application', 'API Service'))],
    ['duplicate profile', profiles + '\n## API Service\n'],
    ['misspelled hint', profiles.replace('*-foundation', '*-fondation')],
  ]) assert.throws(() => checkProfiles(changed), assert.AssertionError, name);
  checkProfiles(profiles.replace(api, 'PLACEHOLDER').replace(app, api).replace('PLACEHOLDER', app));
});

test('project patterns resolve to headings and route applicable workflows', () => {
  checkProfiles(profiles);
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

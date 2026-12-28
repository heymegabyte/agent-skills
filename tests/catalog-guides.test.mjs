import { discoverSkills } from '../bin/lib/skill-catalog.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const guide = readFileSync(join(root, 'llms.txt'), 'utf8');

test('every index entry has one destination and every local destination ships', () => {
  const paths = new Set();
  for (const line of guide.split('\n').filter(line => line.startsWith('- '))) {
    const match = /^- \[[^\]]+\]\(([^)\s]+)\)(?:: .+)?$/.exec(line);
    assert.ok(match, line);
    assert.equal(line.split('](').length, 2, line);
    const target = match[1];
    assert.ok(!paths.has(target), target);
    paths.add(target);
    if (!target.startsWith('https://')) {
      assert.ok(!target.startsWith('/') && !target.split('/').includes('..'), target);
      assert.ok(lstatSync(join(root, target)).isFile(), target);
    }
  }
  const indexed = [...paths].filter(path => path.endsWith('/SKILL.md'));
  assert.deepEqual(indexed.sort(), discoverSkills(root).map(skill => skill.path).sort());
  assert.ok(paths.has('reference/multi-harness-portability.md'));
  const files = dir => readdirSync(join(root, dir), { withFileTypes: true });
  const profiles = files('agents').filter(f => f.isFile() && f.name.endsWith('.md'));
  const skills = files('.').filter(f => f.isDirectory() && /^\d\d-/.test(f.name));
  assert.ok(skills.length && profiles.length);
  for (const f of skills) assert.ok(paths.has(f.name + '/SKILL.md'), f.name);
  for (const f of profiles) assert.ok(paths.has('agents/' + f.name), f.name);
  assert.ok(guide.includes(profiles.length + ' profiles'));
});

test('long guide contains the exact index and conventions', () => {
  const conventions = readFileSync(join(root, 'CONVENTIONS.md'), 'utf8');
  assert.equal(readFileSync(join(root, 'llms-full.txt'), 'utf8') ===
    guide + '\n## Full Conventions\n\n' + conventions, true, 'Run node bin/sync-llms.mjs --write');
});

test('drift and invalid invocations leave files intact until explicit regeneration', t => {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-guides-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'bin'));
  const script = join(dir, 'bin/sync-llms.mjs');
  copyFileSync(join(root, 'bin/sync-llms.mjs'), script);
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  const output = join(dir, 'llms-full.txt');
  const input = join(dir, 'llms.txt');
  writeFileSync(input, 'Index\n');
  writeFileSync(join(dir, 'CONVENTIONS.md'), 'Guide\n');
  assert.equal(run('--check').status, 1);
  assert.equal(run('--write').status, 0);
  const original = readFileSync(output, 'utf8');
  writeFileSync(input, 'Revised\n');
  assert.equal(run().status, 1);
  assert.equal(run('--check', '--write').status, 2);
  assert.equal(readFileSync(output, 'utf8'), original);
  assert.equal(run('--write').status, 0);
  assert.equal(run('--check').status, 0);
  rmSync(output);
  symlinkSync(input, output);
  assert.equal(run('--write').status, 1);
  assert.equal(readFileSync(input, 'utf8'), 'Revised\n');
});

test('the instruction guide links each client to its own discovery rules', () => {
  const section = readFileSync(join(root, 'CONVENTIONS.md'), 'utf8')
    .split('## Project instruction discovery\n')[1]?.split('\n## ')[0];
  assert.ok(section);
  for (const [host, markers] of [
    ['code.claude.com', ['CLAUDE.md', '/memory']],
    ['developers.openai.com', ['AGENTS.override.md', 'project_doc_max_bytes']],
    ['geminicli.com', ['GEMINI.md', '/memory show']],
    ['antigravity.google', ['agy', 'AGENTS.md', 'GEMINI.md']],
    ['opencode.ai', ['AGENTS.md', 'CLAUDE.md']],
  ]) {
    const entry = section.split('\n').find(line => line.includes('https://' + host + '/'));
    for (const marker of markers) assert.ok(entry?.includes(marker), host + ' ' + marker);
  }
});

test('offline summary distinguishes numbered references, named skills and aliases', () => {
  const skills = discoverSkills(root);
  const numbered = skills.filter(({ dir }) => /^\d\d-/.test(dir));
  const named = skills.filter(({ dir }) => !/^\d\d-/.test(dir));
  const references = group => new Set(group.flatMap(skill => skill.referencePaths)).size;
  const profiles = readdirSync(join(root, 'agents'), { withFileTypes: true }).filter(e => e.name.endsWith('.md'));
  const aliases = profiles.filter(e => e.isSymbolicLink());
  const summary = guide.split('\n')[2];
  for (const claim of [
    numbered.length + ' skill categories', references(numbered) + ' reference docs in numbered categories',
    named.length + ' named skills with ' + references(named) + ' additional references',
    profiles.length + ' agents including ' + aliases.length + ' repository aliases',
  ]) assert.ok(summary.includes(claim), claim);
});

test('README routes match the router and resolve to released skills', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  const router = readFileSync(join(root, '_router.md'), 'utf8');
  const examples = readme.split('## Task Routing\n')[1].split('## Philosophy')[0];
  const skills = discoverSkills(root);
  const rows = examples.split('## Ideal Prompts')[0].split('\n').filter(line => line.startsWith('|')).slice(2);
  assert.ok(rows.length >= 8, 'Expected at least eight documented routes');
  const seen = new Set();
  for (const row of rows) {
    const cells = row.split('|').map(cell => cell.trim());
    assert.equal(cells.length, 4, row);
    const [, label, route] = cells;
    assert.ok(!seen.has(label), label);
    seen.add(label);
    const canonical = router.split('\n').find(line => line.startsWith('- **' + label + '** → '));
    assert.ok(canonical, label);
    const expected = canonical.split(' → ')[1].match(/^`\d\d(?:\/[^`]+)?`(?:, `\d\d(?:\/[^`]+)?`)*/);
    assert.equal(route, expected?.[0].replaceAll(', ', ' → '), label);
    for (const item of route.split(' → ')) {
      const [id, name] = item.slice(1, -1).split('/');
      const skill = skills.find(s => s.dir.startsWith(id + '-'));
      assert.ok(skill, item);
      if (name) assert.ok(skill.referencePaths.includes(skill.dir + '/' + name + '.md'), item);
    }
  }
  assert.doesNotMatch(examples, /CLOUDFLARE_API_KEY|skip api key gate|auto-implements/i);
});

test('the README links only to canonical profiles in the published index', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  const section = readme.split('## Agents\n')[1].split('## Hard Gates')[0];
  const profiles = readdirSync(join(root, 'agents'), { withFileTypes: true })
    .filter(file => file.isFile() && file.name.endsWith('.md'));
  assert.ok(section.includes(profiles.length + ' canonical profiles'));
  const links = [...section.matchAll(/\]\((agents\/[^)]+\.md)\)/g)];
  assert.ok(links.length);
  for (const [, path] of links) {
    assert.ok(lstatSync(join(root, path)).isFile(), path);
    assert.ok(guide.includes('](' + path + ')'), path);
  }
});

test('installation distinguishes local discovery from Antigravity sign-in', () => {
  const install = readFileSync(join(root, 'README.md'), 'utf8').split('## Install\n')[1].split('\n## ')[0];
  assert.match(install, /gemini skills list/);
  assert.match(install, /agy login/);
  assert.match(install, /CONVENTIONS\.md#project-instruction-discovery/);
});

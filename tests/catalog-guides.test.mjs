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

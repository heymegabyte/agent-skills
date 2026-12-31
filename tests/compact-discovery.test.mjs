import test from 'node:test';
import assert from 'node:assert/strict';
import { discoverSkills } from '../bin/lib/skill-catalog.mjs';
import { resolve } from 'node:path';

const skills = discoverSkills(resolve(import.meta.dirname, '..'));
test('discovery stays under the local 6 KiB regression target', () => {
  const listing = skills.map(s => '- ' + s.name + ': ' + s.description + '\n').join('');
  assert.ok(Buffer.byteLength(listing) <= 6144, String(Buffer.byteLength(listing)));
  assert.equal(new Set(skills.map(s => s.name)).size, skills.length);
  assert.equal(new Set(skills.map(s => s.description)).size, skills.length);
});

import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

test('one-entry worker profile preserves every explicit route and refuses overwrite', t => {
  const home = mkdtempSync(resolve(tmpdir(), 'compact-worker-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const run = () => spawnSync(process.execPath, [resolve(import.meta.dirname, '../bin/compact-skill-profile.mjs'), '--create', resolve(home, 'catalog')], { encoding: 'utf8' });
  const first = run();
  assert.equal(first.status, 0, first.stderr);
  assert.ok(JSON.parse(first.stdout).singleEntryBytes < 128);
  const index = JSON.parse(readFileSync(resolve(home, 'catalog/emdash-router/routes.json'), 'utf8'));
  for (const skill of skills) assert.equal(index[skill.name], skill.path);
  assert.notEqual(run().status, 0);
});

test('offline discovery resolves budget warnings and JSON sites without explicit skill names', t => {
  const dir = mkdtempSync(resolve(tmpdir(), 'offline-discovery-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = resolve(import.meta.dirname, '..');
  for (const [prompt, target] of [
    ['Exceeded skill context budget in Orca', 'skills/orca-coordination'],
    ['Build a SaaS with theme.tools and json-render', '15-site-generation'],
  ]) {
    const result = spawnSync('python3', ['bin/skill-router.py', 'route', '--prompt-stdin', '--cwd', root, '--pass', 'initial', '--offline'], {
      cwd: root, input: prompt, encoding: 'utf8', env: { ...process.env, AGENT_SKILLS_ROOT: root, AGENT_SKILLS_STATE_ROOT: dir },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.ok(JSON.parse(result.stdout).shortlist.includes(target), target);
  }
});

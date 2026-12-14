import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const parser = 'bin/lib/skill_metadata.py';
const report = 'bin/skill-health-report.mjs';

// Preserve the installed PyYAML location when redirecting HOME to a fixture.
const pythonPath = execFileSync('python3', ['-B', '-c',
  'from pathlib import Path; import yaml; print(Path(yaml.__file__).resolve().parents[1])'],
{ encoding: 'utf8' }).trim();

function fixture(t, prefix = 'health-') {
  const root = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function file(path, value) {
    const full = join(root, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, value);
  }
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  for (const path of [parser, report]) copyFileSync(new URL('../' + path, import.meta.url), join(root, path));
  function skill(id, triggers, body = '') {
    const text = ['---', 'name: ' + id.slice(3), 'description: Example', 'triggers: ' + triggers, '---', body].join('\n');
    file(id + '/SKILL.md', text);
    return text;
  }
  function run(...args) {
    return spawnSync(process.execPath, [join(root, report), ...args], {
      cwd: tmpdir(), env: { PATH: process.env.PATH, HOME: root, PYTHONPATH: pythonPath }, encoding: 'utf8', timeout: 15000,
    });
  }
  function json() {
    const result = run('--json', '--ci');
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  }
  return { root, file, skill, run, json };
}

test('decoded paths, distinct YAML phrases, recursive Unicode estimates and unchanged catalog output', t => {
  const { root, skill, file, json } = fixture(t, 'skills #100% ');
  const text = skill('01-one', '["make, it]", "MAKE, IT]", "café", "café"]', '🚀🚀🚀🚀');
  file('01-one/docs/guide.md', '🌱🌱🌱🌱');
  file('01-one/no.txt', 'ignored');
  skill('02-two', '\n  - "example" # a comment\n  - example\n  - >-\n    a phrase\n    in two lines');
  const byId = Object.fromEntries(json().skills.map(row => [row.id, row]));
  assert.equal(byId['01-one'].triggers, 2);
  assert.equal(byId['02-two'].triggers, 2);
  assert.equal(byId['01-one'].tokens, Math.ceil([...text].length / 4) + 1);
  const raw = spawnSync('python3', ['-B', parser, '01-one/SKILL.md'], { cwd: root, encoding: 'utf8' });
  assert.equal(raw.status, 0, raw.stderr);
  assert.deepEqual(JSON.parse(raw.stdout), [{ name: 'one', description: 'Example', body: '🚀🚀🚀🚀' }]);
});

test('combine names and directory IDs from JSON, arrays and JSON Lines only', t => {
  const { file, skill, json } = fixture(t);
  skill('01-one', '[]');
  skill('02-two', '[]');
  const dir = '.claude/agent-memory/';
  file(dir + 'events.jsonl', '{"skill":"one"}\nnull\nbroken\n{"name":"01-one"}\n');
  file(dir + 'one.json', JSON.stringify({ skillId: 'one' }, null, 2));
  file(dir + 'array.json', '[{"name":"01-one"},null]');
  file(dir + 'notes.md', '{"name":"two"}');
  const rows = json().skills;
  assert.equal(rows.find(row => row.id === '01-one').activations, 4);
  assert.equal(rows.find(row => row.id === '02-two').activations, 'unknown');
});

test('reject invalid YAML rather than silently assigning zero triggers', t => {
  const { skill, run } = fixture(t);
  skill('01-one', '[false]');
  const result = run('--json');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /01-one.*triggers/);
});

test('stable ties, advisory top five, complete piped JSON and human output', t => {
  const { skill, run, json } = fixture(t);
  const ids = Array.from({ length: 99 }, (_, i) => String(i + 1).padStart(2, '0') + '-item');
  for (const id of [...ids].reverse()) skill(id, '[]');
  const { skills, reviewCandidates } = json();
  assert.deepEqual(skills.map(row => row.id), ids);
  assert.deepEqual(reviewCandidates, ids.slice(0, 5));
  assert.ok(skills.every(row => row.health === 0.9804 && row.reviewCandidate === reviewCandidates.includes(row.id)));
  const human = run('--ci');
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /Review Candidates/);
  assert.match(human.stdout, /5\. 05-item/);
});

test('the largest skill with no triggers leads the review queue after sorting', t => {
  const { skill, json } = fixture(t);
  skill('01-heavy', '[]', 'a'.repeat(500));
  skill('02-middle', '[project]', 'b'.repeat(100));
  skill('03-light', '[send, receive]');
  const { skills, reviewCandidates } = json();
  assert.equal(skills[0].id, '03-light');
  assert.equal(skills[0].health, 100);
  assert.equal(skills.at(-1).health, 0);
  assert.equal(reviewCandidates[0], '01-heavy');
});

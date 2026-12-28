import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const file = join(root, 'evals/router-routing-cases.json');
const { cases } = JSON.parse(readFileSync(file, 'utf8'));

test('every routable skill has a positive case with the expected selection reason', () => {
  const targets = new Set(cases.flatMap(row => row.required_trigger_matches ?? []));
  const skills = readdirSync(root, { withFileTypes: true })
    .filter(dir => dir.isDirectory() && readdirSync(join(root, dir.name)).includes('SKILL.md'))
    .map(dir => dir.name);
  assert.ok(skills.includes('01-operating-system'));
  assert.ok(cases.some(row => row.required?.includes('01-operating-system')));
  assert.deepEqual(skills.filter(id => id !== '01-operating-system' && !targets.has(id)), []);
});

test('the installed evaluator executes the entire matrix twice without model access', () => {
  const run = spawnSync('python3', ['-B', 'bin/eval-skill-router.py'], {
    cwd: root, encoding: 'utf8', timeout: 180000,
    env: { ...process.env, AGENT_SKILLS_DISABLE_EMBEDDINGS: '1' },
  });
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const report = JSON.parse(run.stdout);
  assert.equal(report.status, 'pass');
  assert.deepEqual(report.cases.map(row => row.id), cases.map(row => row.id));
  for (const row of report.cases) {
    assert.equal(row.deterministic, true, row.id);
    for (const key of ['missing', 'missing_trigger_matches', 'forbidden']) {
      assert.deepEqual(row[key], [], row.id);
    }
  }
});

test('discovery and mock guidance distinguish listing, routing and execution', () => {
  for (const id of ['internal-skill-discovery', 'eval-mock-mode-discipline']) {
    const text = readFileSync(join(root, 'rules', id + '.md'), 'utf8');
    assert.match(text, /^description: .*Use when /m);
    assert.match(text, /python3 bin\/eval-skill-router\.py/);
    assert.ok(cases.some(row => row.required_trigger_matches?.includes('rules/' + id)));
  }
});

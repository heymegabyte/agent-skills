import assert from 'node:assert/strict';
import { discoverSkills } from '../bin/lib/skill-catalog.mjs';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const releaseCount = discoverSkills(fileURLToPath(new URL('../', import.meta.url))).length;
const cli = new URL('../bin/skill-quality-scores.mjs', import.meta.url);
const run = (...args) => spawnSync(process.execPath, [fileURLToPath(cli), ...args], { encoding: 'utf8' });

test('score the same skills as the harness without assigning named extensions a pack penalty', () => {
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, new RegExp('Skills scanned: ' + releaseCount + '\\b'));
  assert.match(result.stdout, /Max possible: 23/);
  assert.match(result.stdout, /openclaw-integration[^\n]+N\/A/);
  assert.doesNotMatch(result.stdout, /\/18\b/);
});

test('thresholds apply to suggestions and invalid input fails', () => {
  const result = run('--threshold', '1');
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /score=[1-9]/);
  for (const args of [['--threshold'], ['--threshold', '-1'], ['--threshold', '2junk'], ['--unknown']]) {
    assert.notEqual(run(...args).status, 0);
  }
});

test('score distinct signals, complete fences and real bullets without counting example links', async () => {
  const { scoreSkill } = await import(cli.href);
  const input = { dir: '01-test', description: 'D1 and Vitest in a complete and specific description of this particular procedure.',
    body: '- a\n- b\n- c\n- d\n- e', metadataScore: 5, packs: ['core'] };
  const result = scoreSkill(input);
  assert.equal(result.descScore, 5);
  assert.equal(result.exampleScore, 1);
  assert.equal(result.packScore, 3);
  const example = scoreSkill({ ...input, body: '~~~txt\n[[sample]]\n<!-- budget: ~23 -->\n~~~\n[[one]]' });
  assert.equal(example.exampleScore, 2);
  assert.equal(example.linkScore, 1);
  assert.equal(example.budgetScore, 0);
  assert.equal(scoreSkill({ ...input, body: '~~~\nopen' }).exampleScore, 0);
});

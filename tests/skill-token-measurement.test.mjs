import assert from 'node:assert/strict';
import test from 'node:test';
import { inventory, bodyEvidence } from '../bin/lib/skill-health.mjs';

test('all canonical skills have one valid budget', () => {
  const { skills } = inventory();
  assert.deepEqual(skills.filter(skill => bodyEvidence(skill.body).budget === null).map(skill => skill.dir), []);
});

test('the largest entry controls the result and a limit is inclusive', async () => {
  const { compareCounts } = await import('../bin/lib/skill-token-measurement.mjs');
  const skill = { dir: 'demo', body: '<!-- budget: ~100 -->' };
  assert.equal(compareCounts([skill], [[100, 99, 100]]).failed, false);
  for (const row of [[101, 98, 99], [99, 101, 99], [99, 99, 101]]) {
    const result = compareCounts([skill], [row]);
    assert.equal(result.failed, true);
    assert.match(result.text, /demo.*over/);
  }
  for (const body of ['', '<!-- budget: ~0 -->', skill.body + '\n' + skill.body]) {
    assert.equal(compareCounts([{ ...skill, body }], [[1, 1, 1]]).failed, true);
  }
  for (const counts of [[], [[1, 2]], [[0, 2, 3]], [[1, '2', 3]], [[1, 2, 3.5]], [[1, 2, 3], [1, 2, 3]]]) {
    assert.throws(() => compareCounts([skill], counts), /measurement/);
  }
  assert.equal(compareCounts([], []).failed, false);
});

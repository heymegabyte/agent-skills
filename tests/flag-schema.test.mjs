import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const example = read('reference/feature-flags.md').match(/```sql\n([\s\S]+?)\n```/)[1];

test('the registry starts disabled and rejects impossible rollouts', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(example);
  db.exec(example);
  db.exec("INSERT INTO feature_flags(key) VALUES ('first_visit')");
  const row = () => db.prepare('SELECT enabled, rollout_percent, stage FROM feature_flags').get();
  assert.deepEqual({ ...row() }, { enabled: 0, rollout_percent: 0, stage: 'experimental' });
  for (const assignment of [
    'enabled=2', 'enabled=1', 'rollout_percent=-1', 'rollout_percent=101', 'rollout_percent=1.5',
    "stage='pilot'", "stage='killswitch',enabled=1", "e2e_tests='{}'", "e2e_tests='not JSON'",
    "stage='beta',rollout_percent=1.5", "stage='beta',rollout_percent=101",
  ]) assert.throws(() => db.exec('UPDATE feature_flags SET ' + assignment), /constraint/i, assignment);
  for (const key of [null, '', 'A', 'two words', 'a'.repeat(33), 'odd__name', 'end_']) {
    assert.throws(() => db.prepare('INSERT INTO feature_flags(key) VALUES (?)').run(key), /constraint/i);
  }
  db.exec("UPDATE feature_flags SET stage='beta', enabled=1, rollout_percent=10");
  assert.equal(row().rollout_percent, 10);
  db.exec("UPDATE feature_flags SET stage='killswitch', enabled=0");
  assert.throws(() => db.exec('UPDATE feature_flags SET enabled=1'), /constraint/i);
  assert.equal(row().enabled, 0);
});

test('the published policy keeps stop decisions ahead of overrides', () => {
  const rule = read('rules/feature-flags.md');
  assert.match(rule, /emergency stop takes precedence/i);
  assert.doesNotMatch(rule, /Always wins|invalidate immediately/i);
});

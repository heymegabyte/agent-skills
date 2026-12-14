import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const guide = readFileSync('06-build-and-slice-loop/onboarding-and-first-run.md', 'utf8');
const queries = [...guide.matchAll(/^```sql\n([\s\S]*?)^```/gm)].map((match) => match[1]);

function fixture(t) {
  assert.equal(queries.length, 5);
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(queries[0]);
  const [enrol, dismiss, save, report] = queries.slice(1).map((sql) => db.prepare(sql));
  const read = (workspace) =>
    db.prepare('SELECT * FROM first_run WHERE workspace = ? AND member = ?').get(workspace, 'a');
  return { db, enrol, dismiss, save, report, read };
}

test('dismissal and re-entry preserve separate membership progress', (t) => {
  const { enrol, dismiss, save, read } = fixture(t);
  enrol.run('one', 'a', 100);
  enrol.run('two', 'a', 101);
  dismiss.run(1, 'one', 'a');
  enrol.run('one', 'a', 200);
  assert.deepEqual(
    { ...read('one') },
    {
      workspace: 'one',
      member: 'a',
      joined_ms: 100,
      dismissed: 1,
      saved_ms: null,
    },
  );
  assert.equal(read('two').dismissed, 0);
  assert.equal(save.run(210, 'one', 'a').changes, 1);
  assert.equal(save.run(220, 'one', 'a').changes, 0);
  dismiss.run(0, 'one', 'a');
  assert.equal(read('one').saved_ms, 210);
  assert.equal(read('one').dismissed, 0);
  assert.equal(read('two').saved_ms, null);
});

test('invalid dates, missing memberships and malformed preferences cannot activate', (t) => {
  const { enrol, dismiss, save, read } = fixture(t);
  enrol.run('one', 'a', 100);
  assert.throws(() => dismiss.run(2, 'one', 'a'), /CHECK/);
  assert.throws(() => save.run(99, 'one', 'a'), /CHECK/);
  assert.equal(save.run(110, 'one', 'b').changes, 0);
  assert.equal(read('one').saved_ms, null);
});

test('cohort boundaries exclude partial observation and late activation', (t) => {
  const { enrol, save, report } = fixture(t);
  const day = 86_400_000;
  const results = () => ({ ...report.get(10, 20, day + 15) });
  assert.deepEqual(results(), { eligible: 0, activated: 0, rate: null });
  for (const start of [9, 10, 11, 12, 15, 16, 20]) {
    enrol.run('one', String(start), start);
    if (start !== 12) save.run(start === 11 ? day + start : start, 'one', String(start));
  }
  assert.deepEqual(results(), { eligible: 4, activated: 2, rate: 0.5 });
  assert.equal(report.get(10, 20, day + 21).eligible, 5);
});

test('rolling back a failed draft transaction removes its milestone', (t) => {
  const { db, enrol, save, read } = fixture(t);
  enrol.run('one', 'a', 100);
  db.exec('CREATE TABLE drafts (id INTEGER PRIMARY KEY); BEGIN; INSERT INTO drafts VALUES (1)');
  save.run(101, 'one', 'a');
  assert.throws(() => db.exec('INSERT OR ROLLBACK INTO drafts VALUES (1)'), /UNIQUE/);
  assert.equal(read('one').saved_ms, null);
  assert.equal(db.prepare('SELECT count(*) AS n FROM drafts').get().n, 0);
});

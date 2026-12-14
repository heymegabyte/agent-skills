import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const guide = readFileSync(
  new URL('../13-observability-and-growth/user-feedback-collection.md', import.meta.url),
  'utf8',
);

async function setup(t) {
  const sql = [...guide.matchAll(/^```sql\n([\s\S]*?)^```/gm)].map((match) => match[1]);
  assert.equal(sql.length, 4);
  const [schema, approve, withdraw, list] = sql;
  const code = guide.split('```js\n')[1].split('\n```')[0];
  const { save, nps } = await import('data:text/javascript,' + encodeURIComponent(code));
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(schema);
  const adapter = {
    prepare: (stmt) => ({
      bind: (...args) => ({ first: async () => db.prepare(stmt).get(...args) ?? null }),
    }),
  };
  return {
    save: (body, site = 'a') => save(adapter, site, 'member', body),
    count: () => db.prepare('SELECT count(*) AS n FROM feedback').get().n,
    db,
    nps,
    approve: (...args) => db.prepare(approve).run(...args).changes,
    withdraw: (...args) => db.prepare(withdraw).run(...args).changes,
    list: (site) =>
      db
        .prepare(list)
        .all(site)
        .map((row) => ({ ...row })),
  };
}

const body = { id: 'order-1', rating: 4, comment: 'Private', page: 'checkout' };

test('a replay records one rating and a changed payload conflicts', async (t) => {
  const { save, count, list } = await setup(t);
  assert.equal(await save(body), 201);
  assert.equal(await save(body), 200);
  assert.equal(await save({ ...body, rating: 3 }), 409);
  assert.equal(count(), 1);
  assert.deepEqual(list('a'), []);
  assert.equal(await save(body, 'b'), 201);
  assert.equal(count(), 2);
});

test('reject malformed ratings, long comments and URL metadata', async (t) => {
  const { save, count } = await setup(t);
  for (const rating of [0, 6, 1.5, '4', null, NaN])
    assert.equal(await save({ ...body, rating }), 400);
  for (const data of [
    null,
    {},
    { ...body, page: '/?q=private' },
    { ...body, comment: '😀'.repeat(501) },
  ]) {
    assert.equal(await save(data), 400);
  }
  assert.equal(count(), 0);
  assert.equal(await save({ ...body, comment: '😀'.repeat(500) }), 201);
});

test('public readback requires permission and moderation within the same site', async (t) => {
  const { db, approve, list, withdraw } = await setup(t);
  const insert = db.prepare(
    'INSERT INTO testimonials(site,id,author,quote,permission) VALUES(?,?,?,?,?)',
  );
  insert.run('a', '1', 'Jo', 'Good', 1);
  insert.run('a', '2', 'Sam', 'No consent', 0);
  assert.deepEqual(list('a'), []);
  assert.equal(approve('b', '1'), 0);
  assert.equal(approve('a', '2'), 0);
  assert.equal(approve('a', '1'), 1);
  assert.deepEqual(list('a'), [{ author: 'Jo', quote: 'Good' }]);
  assert.deepEqual(list('b'), []);
  assert.equal(withdraw('a', '1'), 1);
  assert.equal(approve('a', '1'), 0);
  assert.deepEqual(list('a'), []);
});

test('recommendation surveys count passives in the denominator and distinguish no data', async (t) => {
  const { nps } = await setup(t);
  assert.equal(nps([]), null);
  assert.equal(nps([0, 6, 7, 8, 9, 10]), 0);
  assert.equal(nps([7, 8, 9, 10]), 50);
  assert.equal(nps([0, 6]), -100);
  for (const score of [11, -1, 1.5, null, '7']) assert.throws(() => nps([score]));
});

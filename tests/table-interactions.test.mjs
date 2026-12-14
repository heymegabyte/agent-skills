import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const guide = readFileSync('06-build-and-slice-loop/data-tables.md', 'utf8');

function examples(language, count) {
  const blocks = [...guide.matchAll(/^```(\w+)\n([\s\S]*?)^```/gm)].filter(
    (match) => match[1] === language,
  );
  assert.equal(blocks.length, count, `Expected ${count} ${language} example`);
  return blocks.map((block) => block[2]);
}

async function selection() {
  return import('data:text/javascript,' + encodeURIComponent(examples('javascript', 1)[0]));
}

test('empty and off-page selections never mark a page checked', async () => {
  const { pageState } = await selection();
  const selected = new Set(['other']);
  assert.deepEqual(pageState([], selected), { disabled: true, checked: false, indeterminate: false });
  assert.deepEqual(pageState(['a'], selected), { disabled: false, checked: false, indeterminate: false });
});

test('selecting and clearing a page preserves off-page IDs and prior state', async () => {
  const { pageState, setPage } = await selection();
  const ids = ['a', 'b'];
  const previous = new Set(['a', 'other']);
  assert.deepEqual(pageState(ids, previous), { disabled: false, checked: false, indeterminate: true });
  assert.deepEqual(setPage(ids, previous, false), new Set(['other']));
  const all = setPage(ids, previous, true);
  assert.deepEqual(all, new Set(['a', 'b', 'other']));
  assert.deepEqual(pageState(ids, all), { disabled: false, checked: true, indeterminate: false });
  assert.deepEqual(setPage(ids, all, false), new Set(['other']));
  assert.deepEqual(previous, new Set(['a', 'other']));
  assert.equal(all.size, 3);
});

test('cursor resumes within ties and retains tenant and status through exhaustion', (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`
    CREATE TABLE items (id TEXT, tenant_id TEXT, status TEXT, created_at TEXT);
    INSERT INTO items VALUES
      ('c','one','active','2026-12-01T00:00:00.000Z'), ('b','one','active','2026-12-01T00:00:00.000Z'),
      ('a','one','active','2026-12-01T00:00:00.000Z'), ('d','one','active','2026-12-02T00:00:00.000Z'),
      ('ba','two','active','2026-12-01T00:00:00.000Z'), ('bb','one','pending','2026-12-01T00:00:00.000Z');
  `);
  const [start, read] = examples('sql', 2).map((sql) => db.prepare(sql));
  const next = (date, id) => read.all('one', 'active', date, id, 2);
  const first = start.all('one', 'active', 2);
  assert.deepEqual(first.map((row) => row.id), ['a', 'b']);
  const second = next(first[1].createdAt, first[1].id);
  assert.deepEqual(second.map((row) => row.id), ['c', 'd']);
  assert.deepEqual(next(second[1].createdAt, second[1].id), []);
});

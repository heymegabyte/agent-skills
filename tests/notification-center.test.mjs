import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const guide = readFileSync('06-build-and-slice-loop/notification-center.md', 'utf8');
const blocks = [...guide.matchAll(/^```sql\n([\s\S]*?)^```/gm)].map((match) => match[1]);
const source = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(source, 'missing notification adapter');
const { inboxKey, channels, reader } = await import(
  'data:text/javascript,' + encodeURIComponent(source)
);

function fixture(t) {
  assert.equal(blocks.length, 7);
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(blocks[0]);
  const [append, read, archive, readAll, page, summary] = blocks
    .slice(1)
    .map((sql) => db.prepare(sql));
  const add = (n) => append.run('build-' + n, 'build.failed', 'Build ' + n, 1000);
  return { add, read, archive, readAll, page, summary };
}

test('scope and event identity survive tenant boundaries and replay', (t) => {
  assert.notEqual(inboxKey('a:b', 'c'), inboxKey('a', 'b:c'));
  assert.throws(() => inboxKey('a', ''));
  const a = fixture(t);
  const b = fixture(t);
  assert.equal(a.add(1).changes, 1);
  assert.equal(a.add(1).changes, 0);
  assert.equal(b.add(1).changes, 1);
  assert.equal(a.read.run(1).changes, 1);
  assert.equal(a.read.run(1).changes, 0);
  assert.equal(a.read.run(9).changes, 0);
  assert.equal(a.summary.get().unread, 0);
  assert.equal(b.summary.get().unread, 1);
});

test('badge, stable pagination, read cutoff and archive use the whole inbox', (t) => {
  const { add, archive, readAll, page, summary } = fixture(t);
  for (let i = 1; i <= 23; i++) add(i);
  const first = page.all(null, 0);
  assert.equal(first.length, 20);
  assert.equal(first[0].seq, 23);
  const { unread, through } = summary.get();
  assert.equal(unread, 23);
  add(24);
  assert.deepEqual(
    page.all(first.at(-1).seq, 0).map((x) => x.seq),
    [3, 2, 1],
  );
  assert.equal(readAll.run(999).changes, 0);
  readAll.run(through);
  readAll.run(through);
  assert.deepEqual(
    page.all(null, 1).map((x) => x.seq),
    [24],
  );
  assert.equal(summary.get().unread, 1);
  assert.equal(archive.run(24).changes, 1);
  assert.equal(archive.run(24).changes, 0);
  assert.equal(summary.get().unread, 0);
  assert.equal(page.all(null, 0)[0].seq, 23);
});

test('delivery requires explicit preferences and push readiness', () => {
  const prefs = { content: { inApp: true, email: false, push: true } };
  assert.deepEqual(channels(prefs, 'content', false), ['inApp']);
  assert.deepEqual(channels(prefs, 'content', true), ['inApp', 'push']);
  assert.deepEqual(channels(prefs, 'digest', true), []);
  assert.deepEqual(channels({ content: { email: 'false' } }, 'content', true), []);
});

test('late reads, failed refreshes and cleanup preserve the current snapshot', async () => {
  const seen = [];
  const { refresh, dispose } = reader((x) => seen.push(x));
  const slow = Promise.withResolvers();
  const first = refresh(() => slow.promise);
  await refresh(async () => 'current');
  slow.resolve('old');
  await first;
  await assert.rejects(
    refresh(async () => {
      throw Error('offline');
    }),
    /offline/,
  );
  const pending = refresh(async () => 'late');
  dispose();
  await pending;
  await refresh(assert.fail);
  assert.deepEqual(seen, ['current']);
});

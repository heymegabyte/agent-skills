import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const guide = readFileSync(new URL('../reference/backwards-compatibility-removal-cadence.md', import.meta.url), 'utf8');

function example(language) {
  const blocks = [...guide.matchAll(/^```(\w+)\r?\n([\s\S]+?)^```\r?$/gm)];
  const selected = blocks.filter(match => match[1] === language);
  assert.equal(selected.length, 1, language);
  return selected[0][2];
}

test('only complete observations strictly before the cutoff qualify for review', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('CREATE TABLE route_analytics(route_path TEXT, last_called_at)');
  const insert = db.prepare('INSERT INTO route_analytics VALUES (?, ?)');
  for (const [path, dates] of Object.entries({
    '/quiet': [1, 2], '/active': [3, 110], '/boundary': [5, 100],
    '/unknown': [8, null], '/invalid': [7, 'bad'], '/future': [500], '/negative': [-1],
  })) {
    for (const date of dates) insert.run(path, typeof date === 'number' ? BigInt(date) : date);
  }
  const query = db.prepare(example('sql'));
  assert.deepEqual(query.all(100n).map(row => [row.route_path, row.last_use]), [['/quiet', 2]]);
  insert.run('/quiet', 101n);
  assert.equal(query.all(100n).length, 0);
});

test('deprecation preserves response metadata, body and existing links', async () => {
  const add = runInNewContext(example('js') + '\naddDeprecationHeader', { Response, Headers }, { timeout: 1000 });
  const original = new Response('ok', { status: 202, statusText: 'Accepted', headers: { Link: '</docs>; rel="help"' } });
  const response = add(original, 1704067200, 1711929600);
  assert.equal(response.status, 202);
  assert.equal(response.statusText, 'Accepted');
  assert.equal(response.headers.get('Deprecation'), '@1704067200');
  assert.equal(response.headers.get('Sunset'), 'Mon, 01 Apr 2024 00:00:00 GMT');
  assert.match(response.headers.get('Link'), /rel="help"/);
  assert.match(response.headers.get('Link'), /rel="successor-version"/);
  assert.equal(original.headers.has('Sunset'), false);
  assert.equal(await response.text(), 'ok');
  for (const args of [[2, 1], [1, 1], [1.5, 2], [1, Infinity], [1, 1711929600000], [-1, 2]]) {
    assert.throws(() => add(new Response(), ...args), /schedule/);
  }
});

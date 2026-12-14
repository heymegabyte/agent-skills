import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const read = (name) =>
  readFileSync(new URL('../05-architecture-and-stack/' + name + '.md', import.meta.url), 'utf8');
const guide = read('api-design-and-documentation');
const docs = read('openapi-generation');
function block(source, lang) {
  const code = source.split('```' + lang + '\n')[1]?.split('```')[0];
  assert.ok(code, 'missing ' + lang + ' example');
  return code;
}

async function example(source) {
  return import(
    'data:text/javascript,' + encodeURIComponent(stripTypeScriptTypes(block(source, 'ts')))
  );
}

test('advance from the final returned id and stop at an exact page boundary', async (t) => {
  const { listPage } = await example(guide);
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(block(guide, 'sql'));
  const insert = db.prepare('INSERT INTO items (id, workspace, name) VALUES (?, ?, ?)');
  for (const n of [30, 8, 35, 90, 1]) insert.run(n, n === 8 ? 'other' : 'demo', 'item ' + n);
  const readRows = async (sql, ...args) => db.prepare(sql).all(...args);
  const first = await listPage(readRows, 'demo', 2);
  assert.deepEqual(
    first.data.map((x) => x.id),
    [1, 30],
  );
  assert.equal(first.cursor, '30');
  assert.equal(first.hasMore, true);
  const last = await listPage(readRows, 'demo', 2, first.cursor);
  assert.deepEqual(
    last.data.map((x) => x.id),
    [35, 90],
  );
  assert.equal(last.hasMore, false);
  assert.ok(!Object.hasOwn(last, 'cursor'));
  assert.deepEqual(await listPage(readRows, 'demo', 2, '90'), { data: [], hasMore: false });
  assert.deepEqual(
    (await listPage(readRows, 'other', 20)).data.map((x) => x.id),
    [8],
  );
});

test('reject invalid limits and cursors before reading the database', async () => {
  const { listPage } = await example(guide);
  let reads = 0;
  const reader = async () => {
    reads++;
    return [];
  };
  for (const limit of [0, -1, 1.5, 101, Infinity, NaN, '5'])
    await assert.rejects(listPage(reader, 'demo', limit), RangeError);
  for (const cursor of ['', '-1', '0', '001', '1.5', '1e2', '9007199254740992', ' 3', 2])
    await assert.rejects(listPage(reader, 'demo', 5, cursor), RangeError);
  assert.equal(reads, 0);
});

test('format deprecation and sunset using their distinct wire grammars', async () => {
  const { retirement } = await example(guide);
  const headers = retirement(1893456000, 1924992000);
  assert.equal(headers.Deprecation, '@1893456000');
  assert.equal(headers.Sunset, 'Wed, 01 Jan 2031 00:00:00 GMT');
  assert.throws(() => retirement(1924992000, 1893456000));
  assert.throws(() => retirement(0.5, 1));
});

test('derive both operations from one versioned route and use the active adapter', async () => {
  const { collectionContract, basePath } = await example(docs);
  assert.equal(basePath, '/api/v1');
  const list = collectionContract('get');
  const create = collectionContract('post');
  assert.notEqual(list.operationId, create.operationId);
  assert.equal(
    list.responses[200].content['application/json'].schema.$ref,
    '#/components/schemas/ItemPage',
  );
  assert.equal(
    create.responses[201].content['application/json'].schema.$ref,
    '#/components/schemas/CreatedItem',
  );
  assert.equal(create.requestBody.required, true);
  assert.deepEqual(
    list.parameters.map((p) => p.name),
    ['limit', 'cursor'],
  );
  assert.ok(list.responses[400] && create.responses[400]);
  assert.ok(create.responses[409]);
  for (const symbol of [
    'openAPIRouteHandler',
    'OpenApiGeneratorV31',
    'describeRoute',
    'zValidator',
    'listPage',
    'hasMore',
  ])
    assert.ok(docs.includes(symbol), symbol);
  assert.doesNotMatch(docs, /nextCursor|openapi-typescript-codegen|openAPISpecs\(/);
});

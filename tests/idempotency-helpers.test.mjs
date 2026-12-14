import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  generateIdempotencyKey, idempotencyCheck, InvalidIdempotencyKeyError, IdempotencyKVError,
  isUUIDv4, isUUIDv7, MissingIdempotencyKeyError, parseIdempotencyKey, requireIdempotencyKey, uuidv4, uuidv7,
} from '../template/utils/idempotency.ts';

test('UUID formats have canonical digits and reject wrong versions and variants', () => {
  for (const [generate, valid, other] of [[uuidv4, isUUIDv4, isUUIDv7], [uuidv7, isUUIDv7, isUUIDv4]]) {
    const id = generate();
    assert.ok(valid(id));
    assert.ok(valid(id.toUpperCase()));
    assert.ok(!other(id));
    for (const bad of [null, 0, [id], id + '\n', id.slice(1), id.slice(0, 19) + '7' + id.slice(20)]) {
      assert.equal(valid(bad), false);
    }
  }
  assert.equal(new Set(Array.from({ length: 10 }, () => generateIdempotencyKey())).size, 10);
  assert.ok(isUUIDv7(generateIdempotencyKey()));
  assert.ok(isUUIDv4(generateIdempotencyKey({ format: 'v4' })));
});

test('v7 handles a frozen clock, counter rollover and clock regression within one instance', async t => {
  const now = 0x0190ab12cd34;
  t.mock.timers.enable({ apis: ['Date'], now });
  const { uuidv7: next } = await import('../template/utils/idempotency.ts?frozen');
  let previous = next();
  assert.equal(previous.slice(0, 13), '0190ab12-cd34');
  for (let i = 0; i < 4096; i++) {
    const id = next();
    assert.ok(id > previous && isUUIDv7(id));
    previous = id;
  }
  assert.equal(previous.slice(0, 13), '0190ab12-cd35');
  t.mock.timers.setTime(now - 100);
  assert.ok(next() > previous);
});

test('generated keys round-trip and respect the full prefix budget', () => {
  const id = generateIdempotencyKey({ prefix: 'x'.repeat(218) });
  assert.equal(id.length, 255);
  assert.equal(parseIdempotencyKey(id), id);
  assert.match(generateIdempotencyKey({ prefix: 'order' }), /^order_/);
  for (const prefix of ['x'.repeat(219), '  foo', 'foo\nbar', 'x,y', '"x"', 'foo\\bar']) {
    assert.throws(() => generateIdempotencyKey({ prefix }), InvalidIdempotencyKeyError);
  }
  assert.throws(() => generateIdempotencyKey({ format: 'other' }), TypeError);
});

test('one header preserves quoted spaces and valid escapes, trims only outer HTTP padding', () => {
  for (const input of [null, undefined, '', ' \t', '""']) assert.equal(parseIdempotencyKey(input), null);
  assert.equal(parseIdempotencyKey(' abc-123\t'), 'abc-123');
  assert.equal(parseIdempotencyKey(' \t"abc-123" '), 'abc-123');
  assert.equal(parseIdempotencyKey('" space, \\" \\\\ "'), ' space, " \\ ');
  assert.equal(parseIdempotencyKey('x'.repeat(255)), 'x'.repeat(255));
  for (const bad of ['x'.repeat(256), 'é'.repeat(128), 'a\n', 'a\tb', 'a,b', '"a","b"', '"a', 'a"', 'x\\y', '"a\\q"', '"a\\"', '"a"b"', 'x\u007f']) {
    assert.throws(() => parseIdempotencyKey(bad), InvalidIdempotencyKeyError, bad);
  }
});

test('the Hono guard returns typed errors without reflecting the key', async () => {
  const guard = (method, value) => requireIdempotencyKey({
    req: { method, header(name) { assert.equal(name, 'Idempotency-Key'); return value; } },
    json(body, status) { return Response.json(body, { status }); },
  });
  assert.equal(new MissingIdempotencyKeyError('POST').method, 'POST');
  for (const method of ['post', 'PUT', 'PATCH']) {
    const missing = guard(method);
    assert.equal(missing.status, 400);
    assert.equal((await missing.json()).error, 'missing_idempotency_key');
    assert.equal(guard(method, 'valid'), null);
    const invalid = guard(method, 'private-test-value'.repeat(20));
    assert.equal(invalid.status, 400);
    const payload = await invalid.json();
    assert.equal(payload.error, 'invalid_idempotency_key');
    assert.doesNotMatch(payload.message, /private-test-value/);
  }
  for (const method of ['GET', 'HEAD', 'DELETE']) assert.equal(guard(method), null);
});

test('ordinary cache reads never overwrite data, including a cached JSON null', async () => {
  const writes = [];
  for (const value of [null, 'null', 'false', '0', '{"x":1}']) {
    const result = await idempotencyCheck({ async get() { return value; }, async put(...args) { writes.push(args); } }, 'key');
    assert.deepEqual(result, { hit: value !== null, cached: value === null ? null : JSON.parse(value) });
  }
  assert.deepEqual(writes, []);
});

test('explicit renewal requires a valid TTL and tolerates a write failure', async () => {
  const calls = [];
  const kv = { async get() { calls.push('get'); return 'false'; },
    async put(...args) { calls.push(args); throw Error('rate limited'); } };
  for (const ttl of [59, 60.1, NaN, Infinity, 2 ** 53]) await assert.rejects(idempotencyCheck(kv, 'key', ttl), RangeError);
  for (const key of ['', '.', '..', 'é'.repeat(257)]) await assert.rejects(idempotencyCheck(kv, key), InvalidIdempotencyKeyError);
  assert.deepEqual(calls, []);
  assert.deepEqual(await idempotencyCheck(kv, 'key', 60), { hit: true, cached: false });
  assert.deepEqual(calls, ['get', ['key', 'false', { expirationTtl: 60 }]]);
});

test('failed reads and corrupt cache values preserve causes and never renew', async () => {
  let writes = 0;
  for (const failure of [false, Error('read failed'), 'bad-json']) {
    const kv = { async get() { if (typeof failure === 'string') return failure; throw failure; }, async put() { writes++; } };
    await assert.rejects(idempotencyCheck(kv, 'private-test-value', 60), error => {
      assert.ok(error instanceof IdempotencyKVError);
      assert.equal(error.op, 'get');
      assert.equal(error.key, 'private-test-value');
      assert.doesNotMatch(error.message, /private-test-value/);
      if (failure === 'bad-json') assert.ok(error.cause instanceof SyntaxError);
      else assert.equal(error.cause, failure);
      return true;
    });
  }
  assert.equal(writes, 0);
});

test('documented UUID helpers are callable and the example schema runs in SQLite', async () => {
  const guide = readFileSync(new URL('../rules/uuid-version-discipline.md', import.meta.url), 'utf8');
  assert.match(guide, /import \{ uuidv7, uuidv4 \}/);
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(guide.match(/```sql\n([\s\S]*?)\n```/)[1]);
    const id = uuidv7();
    const insert = db.prepare('INSERT INTO payments (id) VALUES (?)');
    insert.run(id);
    assert.throws(() => insert.run(id), /UNIQUE/);
    const row = db.prepare('SELECT id, created_at FROM payments').get();
    assert.equal(row.id, id);
    assert.ok(Number.isSafeInteger(row.created_at) && row.created_at > 0);
  } finally {
    db.close();
  }
});

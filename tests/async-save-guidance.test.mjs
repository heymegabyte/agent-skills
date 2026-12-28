import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { z } from 'zod';

function blocks(name, lang) {
  const doc = readFileSync(new URL('../reference/' + name + '.md', import.meta.url), 'utf8');
  return [...doc.matchAll(/```(\w+)\n([\s\S]*?)```/g)]
    .filter((m) => m[1] === lang)
    .map((m) => m[2]);
}
const notes = 'sync-ui-async-backing';
const examples = (name) =>
  import('data:text/javascript,' + encodeURIComponent(blocks(name, 'js').join('\n')));
const key = '00000000-0000-4000-8000-000000000001';
const scope = ['team', 'alice', key];

test('durable intent is isolated, payload-bound and replayable after interrupted processing', async (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const [schema, insert, select, apply, complete] = blocks(notes, 'sql');
  db.exec(schema);
  const { accept } = await examples(notes);
  const reserve = async (who, text) => {
    db.prepare(insert).run(...who, text);
    return db.prepare(select).get(...who);
  };
  const save = (who, text) => accept(who, text, reserve);
  assert.equal((await save(scope, 'draft')).status, 202);
  assert.equal((await save(scope, 'edited')).status, 409);
  for (const who of [
    ['other', 'alice', key],
    ['team', 'bob', key],
  ])
    assert.equal((await save(who, 'different')).status, 202);
  db.exec('BEGIN');
  db.prepare(apply).run(...scope);
  db.exec('ROLLBACK');
  assert.equal(db.prepare('SELECT count(*) AS n FROM notes').get().n, 0);
  assert.equal((await save(scope, 'draft')).status, 202);
  for (let i = 0; i < 2; i++) {
    db.exec('BEGIN');
    db.prepare(apply).run(...scope);
    db.prepare(complete).run(...scope);
    db.exec('COMMIT');
  }
  assert.equal((await save(scope, 'draft')).status, 200);
  assert.equal((await save(scope, 'edited')).status, 409);
  assert.deepEqual(
    db
      .prepare('SELECT body FROM notes')
      .all()
      .map((row) => row.body),
    ['draft'],
  );
  assert.equal(db.prepare("SELECT count(*) AS n FROM note_work WHERE state='pending'").get().n, 2);
});

test('lost receipt and unrecognized state cannot confirm a save', async () => {
  const { accept } = await examples(notes);
  for (const reserve of [
    async () => {
      throw Error('timeout');
    },
    async () => null,
    async () => ({ body: 'draft', state: 'other' }),
  ]) {
    assert.equal((await accept(scope, 'draft', reserve)).status, 503);
  }
});

test('the same intent survives retries and HTTP error bodies cannot claim success', async () => {
  const { submit } = await examples(notes);
  const intent = { key, body: 'draft' };
  for (const [status, state, expected] of [
    [202, 'pending', 'pending'],
    [200, 'saved', 'saved'],
    [202, 'saved', 'unknown'],
    [500, 'saved', 'unknown'],
    [409, 'saved', 'rejected'],
    [429, 'saved', 'unknown'],
  ]) {
    assert.equal(
      await submit(intent, async (_, init) => {
        assert.equal(init.headers['Idempotency-Key'], key);
        return Response.json({ key, state }, { status });
      }),
      expected,
    );
  }
  for (const send of [
    async () => {
      throw Error('network');
    },
    async () => new Response('<html>'),
    async () => Response.json({ key: 'different', state: 'saved' }),
  ])
    assert.equal(await submit(intent, send), 'unknown');
});

test('auth boundary rejects before validation or protected work and separates outages', async () => {
  const { handle } = await examples('fail-fast-build-fail-soft-prod');
  let calls = 0;
  const work = async () => {
    calls++;
    return Response.json({ ok: true });
  };
  const run = (auth, body = '{"body":"ok"}', id = key) =>
    handle(
      new Request('https://example.test/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': id },
        body,
      }),
      auth,
      z,
      work,
    );
  for (const [auth, status] of [
    [async () => null, 401],
    [async () => ({ allowed: false }), 403],
    [
      async () => {
        throw Error('private');
      },
      503,
    ],
    [async () => ({ allowed: true }), 503],
  ]) {
    const response = await run(auth);
    assert.equal(response.status, status);
    assert.doesNotMatch(await response.text(), /private/);
    if (status === 401) assert.equal(response.headers.get('WWW-Authenticate'), 'Bearer');
  }
  const auth = async () => ({ allowed: true, tenant: 'team', actor: 'alice' });
  for (const body of ['{', '{}', '{"body":"   "}', '{"body":"x","tenant":"other"}'])
    assert.equal((await run(auth, body)).status, 400);
  assert.equal((await run(auth, '{"body":"ok"}', '')).status, 400);
  assert.equal(calls, 0);
  assert.equal((await run(auth)).status, 200);
  assert.equal(calls, 1);
});

test('optional data respects age, scope, value type and cache failures', async () => {
  const { optionalFlag } = await examples('fail-fast-build-fail-soft-prod');
  const fail = async () => {
    throw Error('offline');
  };
  const read = (cached) => optionalFlag('public:beta', 1000, fail, async () => cached);
  const valid = { key: 'public:beta', at: 990, value: true };
  assert.deepEqual(await read(valid), { value: true, degraded: true });
  for (const cached of [
    null,
    { ...valid, at: 1001 },
    { ...valid, at: -90000 },
    { ...valid, key: 'other' },
    { ...valid, value: 'true' },
  ])
    assert.equal((await read(cached)).value, false);
  assert.deepEqual(await optionalFlag('public:beta', 1000, fail, fail), {
    value: false,
    degraded: true,
  });
  assert.deepEqual(await optionalFlag('public:beta', 1000, async () => false, fail), {
    value: false,
    degraded: false,
  });
});

test('a lost response can be reconciled end to end without a second note', async (t) => {
  const { accept, submit } = await examples(notes);
  const { handle } = await examples('fail-fast-build-fail-soft-prod');
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const [schema, insert, select, apply, complete] = blocks(notes, 'sql');
  db.exec(schema);
  const reserve = async (who, body) => {
    db.prepare(insert).run(...who, body);
    return db.prepare(select).get(...who);
  };
  const identity = async () => ({ allowed: true, tenant: 'team', actor: 'alice' });
  const send = (path, init) =>
    handle(new Request(new URL(path, 'https://example.test'), init), identity, z, (who, body) =>
      accept(who, body, reserve),
    );
  const intent = { key, body: ' draft ' };
  assert.equal(
    await submit(intent, async (...args) => {
      await send(...args);
      throw Error('lost');
    }),
    'unknown',
  );
  assert.equal(await submit(intent, send), 'pending');
  assert.equal(await submit({ ...intent, body: 'conflict' }, send), 'rejected');
  db.exec('BEGIN');
  db.prepare(apply).run(...scope);
  db.prepare(complete).run(...scope);
  db.exec('COMMIT');
  assert.equal(await submit(intent, send), 'saved');
  assert.deepEqual(
    db
      .prepare('SELECT body FROM notes')
      .all()
      .map((row) => row.body),
    ['draft'],
  );
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const guide = readFileSync(
  new URL('../06-build-and-slice-loop/file-uploads-and-storage.md', import.meta.url),
  'utf8',
);
const sql = guide.split('```sql\n')[1].split('\n```')[0];
const source = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(source, 'Missing upload receipt example');
const { reserve, save, retire } = await import(
  'data:text/javascript,' + encodeURIComponent(source)
);

function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(sql);
  const stored = new Map();
  const env = {
    DB: {
      prepare(query) {
        const stmt = db.prepare(query);
        return {
          bind: (...args) => ({ run: () => stmt.run(...args), first: () => stmt.get(...args) }),
        };
      },
    },
    R2: {
      async put(key, bytes, options) {
        assert.equal(options.onlyIf.get('if-none-match'), '*');
        if (stored.has(key)) return null;
        const sha256 = await crypto.subtle.digest('SHA-256', bytes);
        assert.deepEqual(sha256, options.sha256);
        const record = { size: bytes.byteLength, checksums: { sha256 } };
        stored.set(key, record);
        return record;
      },
      head: (key) => stored.get(key),
      delete: (key) => stored.delete(key),
    },
  };
  return { env, stored, state: () => db.prepare('SELECT state FROM uploads').get().state };
}

const bytes = Uint8Array.of(1, 2, 3);

test('replay after a lost acknowledgement completes exactly one reservation', async (t) => {
  const { env, stored, state } = fixture(t);
  const id = await reserve(env, 'team');
  const put = env.R2.put;
  env.R2.put = async (...args) => {
    await put(...args);
    throw Error('lost');
  };
  await assert.rejects(save(env, 'team', id, bytes), /lost/);
  assert.equal(state(), 'pending');
  env.R2.put = put;
  await assert.rejects(save(env, 'team', id, Uint8Array.of(3, 2, 1)));
  assert.equal(state(), 'pending');
  const receipt = await save(env, 'team', id, bytes);
  assert.equal(receipt.id, id);
  assert.equal(receipt.size, 3);
  assert.equal(state(), 'ready');
  assert.deepEqual(await save(env, 'team', id, bytes), receipt);
  assert.equal(stored.size, 1);
});

test('reject missing reservations, invalid lengths and unconfirmed writes', async (t) => {
  const { env, stored, state } = fixture(t);
  const id = await reserve(env, 'team');
  await assert.rejects(save(env, 'other', id, bytes));
  await assert.rejects(save(env, 'team', id, new Uint8Array()));
  await assert.rejects(save(env, 'team', id, new Uint8Array(8_388_609)));
  assert.equal(stored.size, 0);
  env.R2.head = () => null;
  await assert.rejects(save(env, 'team', id, bytes));
  assert.equal(state(), 'pending');
  env.R2.head = () => ({ size: 3 });
  await assert.rejects(save(env, 'team', id, bytes));
  assert.equal(state(), 'pending');
});

test('retirement racing a writer wins and cleanup can retry', async (t) => {
  const { env, stored, state } = fixture(t);
  const id = await reserve(env, 'team');
  const head = env.R2.head;
  env.R2.head = async (key) => {
    const record = head(key);
    await retire(env, 'team', id);
    return record;
  };
  await assert.rejects(save(env, 'team', id, bytes));
  assert.equal(state(), 'retired');
  await assert.rejects(save(env, 'team', id, bytes));
  await retire(env, 'team', id);
  assert.equal(stored.size, 0);
});

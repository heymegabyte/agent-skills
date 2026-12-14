import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../07-quality-and-verification/evidence-collection.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[2]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

const png = Uint8Array.of(1, 2);
test('manifest commits last under a new prefix with controlled names', async () => {
  const writes = [];
  const bucket = { async put(key, bytes, opts) { writes.push({ key, bytes, opts }); return { size: bytes.byteLength }; } };
  const result = await api.commit(bucket, 'team', 'app', { image: png, video: png, outcome: 'failed' });
  const base = 'evidence/team/app/' + result.id + '/';
  assert.deepEqual(writes.map(w => w.key), ['end.png','run.webm','manifest.json'].map(n => base + n));
  assert.equal(JSON.parse(writes[2].bytes).outcome, 'failed');
  assert.equal(result.files.length, 2);
  await assert.rejects(api.commit(bucket, '../', 'app', { image: png, outcome: 'success' }));
  await assert.rejects(api.commit(bucket, 'team', 'app', { image: new Uint8Array(), outcome: 'success' }));
  assert.equal(writes.length, 3);
});

test('failed writes cannot publish a manifest', async () => {
  const keys = [];
  const bucket = { async put(key) { keys.push(key); return keys.length === 1 ? { size: 2 } : null; } };
  await assert.rejects(api.commit(bucket, 'team', 'a', { image: png, video: png, outcome: 'success' }));
  assert.equal(keys.length, 2);
  assert.ok(!keys.some(k => k.endsWith('manifest.json')));
});

test('paginated listing excludes partial uploads and neighboring paths', async () => {
  const prefix = 'evidence/team/app/';
  const id = crypto.randomUUID();
  const bucket = { async list({ cursor, prefix: root }) {
    assert.equal(root, prefix);
    if (!cursor) return { objects: [{ key: prefix + id + '/end.png' }], truncated: true, cursor: 'next' };
    assert.equal(cursor, 'next');
    return { objects: [{ key: prefix + id + '/manifest.json' }, { key: 'unrelated/manifest.json' }], truncated: false };
  } };
  assert.deepEqual(await Array.fromAsync(api.committed(bucket, 'team', 'app')), [id]);
  await assert.rejects(Array.fromAsync(api.committed({ list: () => ({ objects: [], truncated: true }) }, 'team', 'app')));
});

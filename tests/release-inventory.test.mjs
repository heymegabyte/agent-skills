import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../08-deploy-and-runtime-verification/r2-lifecycle.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

const file = (name, etag = name) => ({ key: 'releases/past/' + name, etag, size: 4 });
const plan = () => ({
  target: 'past', active: 'current', retained: ['rollback'], retired: true,
  now: 1000, keepUntil: 999, objects: [file('index.html'), file('dynamic.js')],
});

test('continue through empty pages and preserve exact keys with no writes', async () => {
  const cursors = [];
  const bucket = { list({ prefix, cursor }) {
    assert.equal(prefix, 'releases/past/');
    cursors.push(cursor);
    if (!cursor) return { objects: [], truncated: true, cursor: 'second' };
    return { objects: plan().objects.toReversed(), truncated: false };
  } };
  assert.deepEqual(await api.review(bucket, plan()), plan().objects.toReversed());
  assert.deepEqual(cursors, [undefined, 'second']);
});

test('block live, retained, premature and malformed requests before reading', async () => {
  for (const patch of [{ target: 'current' }, { target: 'rollback' }, { target: '../' },
    { keepUntil: 1001 }, { active: '' }, { retained: null }, { retired: false },
    { now: NaN }, { objects: [] }, { objects: [file('x'), file('x')] }]) {
    let called = false;
    await assert.rejects(api.review({ list() { called = true; } }, { ...plan(), ...patch }));
    assert.equal(called, false);
  }
});

test('reject changed, missing, extra and duplicate objects and incomplete pages', async () => {
  const [a,b] = plan().objects;
  for (const objects of [[a], [a, b, file('extra')], [a, a], [a, { ...b, size: 5 }],
    [a, { ...b, etag: 'changed' }], [a, { ...b, key: 'sites/client' }]]) {
    await assert.rejects(api.review({ list: () => ({ objects, truncated: false }) }, plan()));
  }
  for (const page of [{ objects: [] }, { objects: [], truncated: true },
    { objects: [], truncated: true, cursor: 'repeat' }]) {
    await assert.rejects(api.review({ list: () => page }, plan()));
  }
});

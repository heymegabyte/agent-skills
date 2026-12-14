import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const doc = readFileSync(new URL('../06-build-and-slice-loop/empty-states-and-loading.md', import.meta.url), 'utf8');
const code = doc.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing runnable guide example');
const { listReader, saveOnce } = await import('data:text/javascript,' + encodeURIComponent(code));

test('empty, filtered, failed and recovered results have distinct actions', async () => {
  const states = [];
  const { load } = listReader(view => states.push(view));
  for (const [data, filter, kind, action] of [
    [[], false, 'empty', 'Create post'], [[], true, 'filtered', 'Clear filters'],
    [null, false, 'error', 'Retry'], [[{ id: 1 }], false, 'ready', null],
  ]) {
    await load(async () => data, filter);
    assert.equal(states.at(-2).busy, true);
    const view = states.at(-1);
    assert.equal(view.busy, false);
    assert.equal(view.kind, kind);
    assert.equal(view.action, action);
  }
});

test('late responses, rejections and cleanup cannot replace the latest view', async () => {
  const states = [];
  const { load, dispose } = listReader(view => states.push(view));
  const slow = Promise.withResolvers();
  const first = load(() => slow.promise);
  const second = load(async () => { throw Error('stale'); });
  await load(async () => ['current']);
  slow.resolve([]);
  await Promise.all([first, second]);
  assert.deepEqual(states.map(x => x.kind), ['pending', 'pending', 'pending', 'ready']);
  assert.deepEqual(states.at(-1).rows, ['current']);
  const end = load(async () => ['late']);
  dispose();
  await end;
  await load(assert.fail);
  assert.equal(states.length, 5);
});

test('duplicate saves are ignored and rejection releases the guard', async () => {
  const changes = [];
  const save = saveOnce(value => changes.push(value));
  const first = save(async () => { throw Error('offline'); });
  assert.equal(await save(assert.fail), false);
  await assert.rejects(first, /offline/);
  assert.equal(await save(async () => {}), true);
  assert.deepEqual(changes, [true, false, true, false]);
});

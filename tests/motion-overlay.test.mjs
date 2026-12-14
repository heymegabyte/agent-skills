import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../06-build-and-slice-loop/easter-eggs.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

test('only a single explicit flag-enabled query starts the overlay', () => {
  assert.equal(api.requested('?Stars', true), true);
  assert.equal(api.requested('?ref=home&Stars=1', true), true);
  for (const query of ['?Stars=0', '?Stars=1&Stars=0', '?star', '']) {
    assert.equal(api.requested(query, true), false);
  }
  for (const flag of [false, 'true', undefined]) assert.equal(api.requested('?Stars', flag), false);
});

test('stable geometry stays bounded at narrow and very large sizes', () => {
  const points = api.constellation();
  assert.deepEqual(points, api.constellation());
  assert.equal(points.length, 64);
  for (const [x, y] of points) assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1);
  assert.deepEqual(api.surface(375, 667, 3), [750, 1334]);
  assert.deepEqual(api.surface(0, 0, 1), [1, 1]);
  assert.ok(Math.max(...api.surface(8000, 5000, 2)) <= 4096);
});

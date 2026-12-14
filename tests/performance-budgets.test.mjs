import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(
  new URL('../07-quality-and-verification/performance-optimization.md', import.meta.url),
  'utf8',
);
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable performance checks');
const { assessField, checkAssets } = await import(
  'data:text/javascript,' + encodeURIComponent(code)
);

const sample = { LCP: [9000, 500, 2500, 1800], INP: [201, 200, 45, 99], CLS: [0, 0, 0.1, 0.8] };

test('field thresholds are inclusive and numeric sorting leaves the source intact', () => {
  const initial = structuredClone(sample);
  assert.deepEqual(assessField(sample, 4), {
    p75: { LCP: 2500, INP: 200, CLS: 0.1 },
    meetsTargets: false,
  });
  assert.deepEqual(sample, initial);
  assert.equal(assessField({ LCP: [2000], INP: [100], CLS: [0.05] }, 1).meetsTargets, true);
});

test('reject a failed tail, insufficient evidence and malformed values', () => {
  for (const [key, value] of Object.entries({ LCP: 2501, INP: 201, CLS: 0.101 })) {
    assert.throws(() => assessField({ ...sample, [key]: [value, 0, 0, 0, value] }, 4), /Exceeded/);
    for (const bad of [undefined, [], [1], [1, 2, 3, null], [1, 2, 3, -1], new Array(4)]) {
      assert.throws(() => assessField({ ...sample, [key]: bad }, 4), /Invalid/);
    }
  }
  for (const minimum of [0, 1.5, NaN, undefined]) assert.throws(() => assessField(sample, minimum));
});

const assets = {
  js: [120000, 80000],
  css: [50000],
  fonts: [100000],
  images: [150000, 200000, 150000],
  hero: 0,
};

test('route totals include every resource and enforce the hero limit independently', () => {
  assert.equal(checkAssets(assets), true);
  assert.equal(checkAssets({ js: [], css: [], fonts: [], images: [], hero: null }), true);
  for (const change of [
    { js: [120000, 80001] },
    { css: [50001] },
    { fonts: [50001, 50000] },
    { images: [1, 200001] },
    { images: [...assets.images, 1] },
    { hero: 1 },
  ])
    assert.throws(() => checkAssets({ ...assets, ...change }), /Exceeded/);
});

test('reject missing or uncertain size evidence', () => {
  for (const change of [
    { js: undefined },
    { css: [Infinity] },
    { images: [0] },
    { fonts: ['12'] },
    { hero: undefined },
    { hero: 3 },
    { js: new Array(1) },
    { js: [1.5] },
  ])
    assert.throws(() => checkAssets({ ...assets, ...change }), /Invalid/);
});

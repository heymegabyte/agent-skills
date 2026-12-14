import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const design = read('10-experience-and-design-system/build-breaking-rules.md');
const motion = read('11-motion-and-interaction-system/build-breaking-rules.md');
async function example(text, name) {
  const block = [...text.matchAll(/^```js\n([\s\S]*?)^```$/gm)]
    .find(([, body]) => body.includes('export function ' + name));
  assert.ok(block, name);
  return (await import('data:text/javascript,' + encodeURIComponent(block[1])))[name];
}

test('gallery membership preserves ordinary links, alternate activation and explicit exclusions', async () => {
  const opensGallery = await example(design, 'opensGallery');
  const photo = { zoomable: true, fullSrc: '/photo.webp', group: 'team' };
  assert.equal(opensGallery(photo), true);
  for (const override of [{ linked: true }, { excluded: true }, { zoomable: false },
    { fullSrc: '' }, { group: '' }, { modified: true }, { excluded: true, linkOptIn: true }]) {
    assert.equal(opensGallery({ ...photo, ...override }), false);
  }
  assert.equal(opensGallery({ ...photo, linked: true, linkOptIn: true }), true);
  assert.equal(opensGallery({ ...photo, linked: true, linkOptIn: true, modified: true }), false);
});

test('restoration captures fractional coordinates before lock and preserves unrelated styles', async () => {
  const captureReturn = await example(design, 'captureReturn');
  const calls = [];
  const page = { scrollX: 21.5, scrollY: 922.75, scrollTo: options => calls.push(options) };
  const restore = captureReturn(page);
  page.scrollY = page.scrollX = 0;
  restore({ focus: options => calls.push(options) });
  assert.deepEqual(calls, [{ preventScroll: true }, { left: 21.5, top: 922.75, behavior: 'instant' }]);
  assert.doesNotMatch(design, /style\.cssText/);
});

test('a long stagger has a bounded total and reduced motion bypasses it', async () => {
  const entranceTiming = await example(motion, 'entranceTiming');
  for (const index of [0, 1, 3, 4, 10000]) {
    const { duration, delay } = entranceTiming(index, false);
    assert.equal(duration, 333);
    assert.equal(delay, Math.min(80 * index, 267));
    assert.ok(duration + delay <= 600);
    assert.deepEqual(entranceTiming(index, true), { duration: 0, delay: 0 });
  }
});

test('shared tokens resolve and release checks avoid phantom validators and mandatory effects', () => {
  const tokens = read('10-experience-and-design-system/design-tokens.md');
  for (const text of [design, motion]) {
    assert.doesNotMatch(text, /validate-[\w-]+\.mjs|animate\.css|state-after === state-before/);
    for (const [, token] of text.matchAll(/var\((--color-[\w-]+)/g)) {
      assert.ok(tokens.includes(token + ':'), token);
    }
  }
  assert.match(design, /Back and Forward/);
  assert.match(design, /aria-expanded/);
  assert.match(motion, /updateCallbackDone/);
});

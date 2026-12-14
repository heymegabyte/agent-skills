import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) =>
  readFileSync(new URL('../12-media-orchestration/' + name + '.md', import.meta.url), 'utf8');
const compression = read('compression-pipeline');
const optimization = read('image-optimization');
const example = optimization.match(/```js\n([\s\S]+?)\n```/);

async function recipe() {
  assert.ok(example, 'missing variant recipe');
  return import('data:text/javascript,' + encodeURIComponent(example[1]));
}

test('plan for actual width including small and intermediate originals', async () => {
  const { widths } = await recipe();
  assert.deepEqual(widths(120), [120]);
  assert.deepEqual(widths(640), [320, 640]);
  assert.deepEqual(widths(700), [320, 640, 700]);
  assert.deepEqual(widths(3000), [320, 640, 1280, 1920]);
  for (const n of [0, -1, NaN, 1.5, '640']) assert.throws(() => widths(n));
});

test('render only recorded candidates and require a fallback', async () => {
  const { picture } = await recipe();
  const rows = [
    { url: '/m/x.webp', format: 'webp', width: 589, height: 300 },
    { url: '/m/x.png', format: 'png', width: 589, height: 300 },
    { url: '/m/y.webp', format: 'webp', width: 320, height: 163 },
  ];
  const { fallback, sources } = picture(rows);
  assert.deepEqual(fallback, rows[1]);
  assert.deepEqual(sources, [{ type: 'image/webp', srcSet: '/m/y.webp 320w, /m/x.webp 589w' }]);
  assert.throws(() => picture([rows[0]]));
  assert.throws(() => picture([...rows, rows[0]]));
  assert.throws(() => picture([{ ...rows[1], height: 0 }]));
});

test('enqueue only after confirmation and reconcile replays', () => {
  assert.doesNotMatch(optimization, /@angular|Pro\+|visually lossless|uploads\.post\('\/presign/);
  for (const token of [
    'CompleteMultipartUpload',
    'dead_letter_queue',
    'meta.changes',
    'withoutEnlargement',
    'autoOrient',
  ])
    assert.ok(optimization.includes(token), token);
});

test('protect source files, budgets and decoded image evidence', () => {
  assert.doesNotMatch(compression, /output_path\.replace|Sub-50ms|lossless[^.]*pngquant/);
  for (const token of [
    'exif_transpose',
    'scrollIntoViewIfNeeded',
    'currentSrc',
    '.decode()',
    'naturalWidth',
  ])
    assert.ok(compression.includes(token), token);
  for (const guide of [compression, optimization])
    for (const limit of ['150KB', '200KB', '500KB', '100KB'])
      assert.ok(guide.includes(limit), limit);
});

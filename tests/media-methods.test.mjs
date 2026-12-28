import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const base = new URL('../12-media-orchestration/', import.meta.url);
const guides = ['30-ideogram-methods.md', 'media-prompts.md', 'templates/PROMPTS.md'].map(
  (path) => ({
    url: new URL(path, base),
    text: readFileSync(new URL(path, base), 'utf8'),
  }),
);
const [methods, brief, prompts] = guides.map((g) => g.text);
function example(doc, language) {
  const code = doc.split('```' + language + '\n')[1]?.split('\n```')[0];
  assert.ok(code, 'expected a ' + language + ' example');
  return code;
}

test('retain all thirty choices with art direction and an alternative for each', () => {
  const items = Array.from(methods.matchAll(/^### (\d+) — .+\n([\s\S]*?)(?=^##|$\n^##)/gm));
  assert.deepEqual(
    items.map((item) => Number(item[1])),
    Array.from({ length: 30 }, (_, i) => i + 1),
  );
  for (const [, id, body] of items) {
    assert.match(body, /\*\*Brief\*\*/, id);
    assert.match(body, /\*\*Fallback\*\*/, id);
  }
  for (const term of [
    '_media_slots.json',
    '_ideogram_assets.json',
    '_unfillable_slots.json',
    'SHA-256',
    'native cursor',
    '40%',
    'five attempts',
    'three attempts',
  ])
    assert.ok(methods.includes(term), term);
});

test('separate the planned slot from the provider quote request', () => {
  const slot = JSON.parse(example(methods, 'json'));
  assert.deepEqual(slot.source_chain, ['original', 'generation', 'licensed_stock']);
  assert.equal(slot.filled_by, null);
  assert.equal(slot.regen_attempts, 0);
  assert.equal(slot.relevance_floor, 8);
  assert.equal(slot.aspect, '16:9');
  const request = JSON.parse(example(brief, 'json'));
  assert.match(brief, /\/v2\/image\/generate\/ideogram-4\?dry_run=true/);
  assert.deepEqual(Object.keys(request).sort(), [
    'async',
    'magic_prompt',
    'num_images',
    'prompt',
    'rendering_speed',
    'resolution',
  ]);
  assert.equal(request.resolution, '2560x1440');
  assert.equal(request.num_images, 1);
  assert.equal(request.async, true);
  assert.equal(request.magic_prompt, 'off');
  assert.equal(request.rendering_speed, 'default');
  assert.equal(request.prompt, slot.dalle_prompt + ' ' + slot.negative_prompt);
  for (const color of slot.brand_palette) assert.ok(request.prompt.includes(color));
});

test('sum whole quotes once and reject unknown costs or overspending', async () => {
  const { planMicros } = await import(
    'data:text/javascript,' + encodeURIComponent(example(methods, 'js'))
  );
  const exact = { object: 'price_quote', qualifier: 'exact', usd_micros: 23000, quantity: 2 };
  const estimate = { ...exact, qualifier: 'estimate', upper_bound_usd_micros: 32000 };
  assert.equal(planMicros([exact, estimate], 55000, 63000), 55000);
  assert.throws(() => planMicros([exact, estimate], 54999, 63000));
  assert.throws(() => planMicros([exact, estimate], 56000, 54999));
  for (const invalid of [
    null,
    {},
    { ...exact, qualifier: 'estimate' },
    { ...estimate, upper_bound_usd_micros: 1 },
    { ...exact, qualifier: 'unknown' },
    { ...exact, usd_micros: -2 },
    { ...exact, usd_micros: 0.75 },
    { ...exact, usd_micros: '23000' },
  ])
    assert.throws(() => planMicros([invalid], 50000, 50000));
  assert.throws(() => planMicros([exact], undefined, 56000));
  assert.throws(() => planMicros([exact, exact], Number.POSITIVE_INFINITY, 56000));
});

test('keep prompts original-first and connect the reviewed delivery guides', () => {
  for (const { url, text } of guides) {
    for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)#]+)/g))
      assert.ok(existsSync(new URL(link, url)), link);
    assert.match(text, /approved originals/i);
    assert.doesNotMatch(
      text,
      /\/v1\/generate|--res=|sora-2|1792x1024|Resend|\$0\.\d+|public\/_ideogram/,
    );
  }
  for (const term of [
    '1200×630',
    '100KB',
    'synthetic data',
    'reduced motion',
    'captions',
    '8/10',
    '9/10',
    'semantic match',
  ])
    assert.ok(prompts.includes(term), term);
});

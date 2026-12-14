import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../07-quality-and-verification/testing-matrices.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

test('duplicate processing requires exactly one new receipt and fulfillment', async () => {
  for (const count of [0, 1, 2]) {
    let calls = 0;
    const check = api.checkReplay(async () => { calls++; return 200; },
      async () => ({ receipts: calls ? count : 0, deliveries: calls ? count : 0 }));
    if (count === 1) { await check; assert.equal(calls, 2); }
    else await assert.rejects(check);
  }
});

test('preexisting records, rejected retries or an extra delivery fail', async () => {
  await assert.rejects(api.checkReplay(assert.fail, async () => ({ receipts: 1, deliveries: 1 })));
  for (const status of [500, 200]) {
    let calls = 0;
    await assert.rejects(api.checkReplay(async () => ++calls === 2 ? status : 200,
      async () => ({ receipts: Number(calls > 0), deliveries: status === 200 ? calls : Number(calls > 0) })));
  }
});

test('six distinct viewports carry explicit dimensions', () => {
  assert.deepEqual(api.sizes.map(([w]) => w), [375, 390, 768, 1024, 1280, 1920]);
  assert.ok(api.sizes.every(([, h]) => Number.isInteger(h) && h > 0));
});

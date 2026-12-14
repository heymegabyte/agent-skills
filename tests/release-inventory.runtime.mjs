import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const { Miniflare } = createRequire(resolve('package.json'))('miniflare');
const guide = readFileSync(new URL('../08-deploy-and-runtime-verification/r2-lifecycle.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1].split('\n```')[0];

test('local R2 distinguishes active objects and rejects changed release bytes', async t => {
  const script = code + `
    export default {
      async fetch(request, env) {
        const plan = await request.json();
        try { return Response.json(await review(env.R2, plan)); }
        catch (error) { return new Response(error.message, { status: 409 }); }
      }
    };`;
  const mf = new Miniflare({
    telemetry: { enabled: false },
    workers: [{ config: {
      name: 'inventory', compatibilityDate: '2026-06-01', exports: {},
      env: { R2: { type: 'r2', name: 'fixture' } },
      manifest: { mainModule: 'inventory.mjs', modulesRoot: process.cwd(),
        modules: { 'inventory.mjs': { type: 'esm', contents: script } } },
    } }],
  });
  t.after(() => mf.dispose());
  const bucket = await mf.getR2Bucket('R2');
  const objects = [];
  for (const key of ['releases/old/entry.js', 'releases/old/lazy chunk.js']) {
    const { etag, size } = await bucket.put(key, 'start');
    objects.push({ key, etag, size });
  }
  const live = 'releases/current/entry.js';
  await bucket.put(live, 'active');
  const body = JSON.stringify({ target: 'old', active: 'current', retired: true,
    retained: ['previous'], now: 1000, keepUntil: 500, objects });
  const run = () => mf.dispatchFetch('https://example.org/', { method: 'POST', body });
  const result = await run();
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), objects);
  await bucket.put(objects[1].key, 'other');
  const changed = await run();
  assert.equal(changed.status, 409);
  assert.equal(await changed.text(), 'Inventory changed');
  assert.equal((await bucket.list()).objects.length, 3);
  assert.equal(await (await bucket.get(live)).text(), 'active');
});

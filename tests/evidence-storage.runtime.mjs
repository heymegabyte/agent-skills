import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const { Miniflare } = createRequire(resolve(process.cwd(), 'package.json'))('miniflare');
const guide = readFileSync(new URL('../07-quality-and-verification/evidence-collection.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[2].split('\n```')[0];

test('Worker commits and lists the private R2 manifest in local storage', async t => {
  const script = code + `
      export default {
        async fetch(request, env) {
          const result = await commit(env.R2, 'test', 'app', {
            image: new Uint8Array([1,2,3]), outcome: 'success',
          });
          const ids = [];
          for await (const id of committed(env.R2, 'test', 'app')) ids.push(id);
          return Response.json({ result, ids });
        }
      };`;
  const mf = new Miniflare({
    telemetry: { enabled: false },
    workers: [{ config: {
      name: 'evidence', compatibilityDate: '2026-06-01', exports: {},
      env: { R2: { type: 'r2', name: 'local' } },
      manifest: { mainModule: 'evidence.mjs', modulesRoot: process.cwd(),
        modules: { 'evidence.mjs': { type: 'esm', contents: script } } },
    } }],
  });
  t.after(() => mf.dispose());
  const response = await mf.dispatchFetch('https://example.org/');
  assert.equal(response.status, 200);
  const { result, ids } = await response.json();
  assert.deepEqual(ids, [result.id]);
  const bucket = await mf.getR2Bucket('R2');
  const prefix = 'evidence/test/app/' + result.id + '/';
  assert.deepEqual(await (await bucket.get(prefix + 'manifest.json')).json(), result);
  assert.equal((await bucket.head(prefix + 'end.png')).size, 3);
});

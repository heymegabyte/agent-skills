import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { stripTypeScriptTypes } from 'node:module';

const guide = readFileSync(new URL('../08-deploy-and-runtime-verification/service-worker.md', import.meta.url), 'utf8');
const source = guide.split('```typescript\n')[2].split('\n```')[0];
const entry = stripTypeScriptTypes(source.replace(/^import .*$/gm, ''));
const only = { url: 'offline.html', revision: 'abc' };
function mount(files, fetch, fallback) {
  let route;
  const setup = new Function('self', 'precache', 'cleanupOutdatedCaches', 'matchPrecache', 'registerRoute', 'fetch', entry);
  setup({ __WB_MANIFEST: files }, () => {}, () => {},
    async () => fallback, (match, handle, method) => { route = { match, handle, method }; }, fetch);
  return route;
}

test('require exactly one revisioned offline entry', () => {
  for (const files of [[], ['offline.html'], [{ url: 'offline.html', revision: null }], [only, { url: 'index.html', revision: 'x' }]]) {
    assert.throws(() => mount(files), /offline/i);
  }
});

test('only exact public documents receive the offline fallback', async () => {
  const route = mount([only], async () => { throw Error('network'); }, new Response('Offline'));
  assert.equal(route.method, 'GET');
  for (const [path, mode, sameOrigin, expected] of [
    ['/about', 'navigate', true, true], ['/about?q=x', 'navigate', true, false],
    ['/api', 'navigate', true, false], ['/', 'cors', true, false], ['/', 'navigate', false, false],
  ]) assert.equal(route.match({ request: { mode }, url: new URL(path, 'https://example.org'), sameOrigin }), expected);
  assert.equal(await (await route.handle({})).text(), 'Offline');
  const evicted = mount([only], async () => { throw Error('offline'); });
  assert.equal((await evicted.handle({})).status, 503);
});

test('HTTP failures remain server responses', async () => {
  for (const status of [401, 404, 500]) {
    const response = new Response('error', { status });
    assert.equal(await mount([only], async () => response).handle({}), response);
  }
});

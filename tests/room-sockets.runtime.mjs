// Run from a consumer workspace containing Miniflare 5.20261208.1 and its workerd binary.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const { Miniflare } = createRequire(resolve('package.json'))('miniflare');
const guide = readFileSync(
  new URL('../05-architecture-and-stack/cf-websocket-do-pattern.md', import.meta.url),
  'utf8',
);
const source = guide.split('```js\n')[1].split('```')[0];
const script =
  source +
  `
export default {
  fetch(request,env) {
    const fixtures = {
      '/one': {room:'alpha',member:'a'},
      '/two': {room:'alpha',member:'b'},
      '/three': {room:'beta',member:'c'},
    };
    return connectRoom(request,env,fixtures[new URL(request.url).pathname]);
  }
};`;

test('exercise named rooms through the local Worker runtime', { timeout: 30000 }, async (t) => {
  const config = JSON.parse(guide.split('```json\n')[1].split('```')[0]);
  const [binding] = config.durable_objects.bindings;
  const mf = new Miniflare({
    telemetry: { enabled: false },
    workers: [
      {
        config: {
          name: 'chat',
          compatibilityDate: '2026-06-01',
          manifest: {
            mainModule: 'room.mjs',
            modulesRoot: process.cwd(),
            modules: { 'room.mjs': { type: 'esm', contents: script } },
          },
          env: {
            [binding.name]: {
              type: 'durable-object',
              worker: 'chat',
              exportName: binding.class_name,
            },
          },
          exports: config.exports,
        },
      },
    ],
  });
  const peers = [];
  t.after(async () => {
    for (const peer of peers) if (peer.readyState === 1) peer.close(1000, 'done');
    await mf.dispose();
  });
  const request = (path) =>
    mf.dispatchFetch('https://site.example' + path, { headers: { Upgrade: 'websocket' } });
  assert.equal((await request('/missing')).status, 403);
  async function connect(path) {
    const response = await request(path);
    assert.equal(response.status, 101);
    const peer = response.webSocket;
    peers.push(peer);
    const queue = [];
    const waiters = [];
    peer.addEventListener('message', (event) => {
      const data = JSON.parse(event.data);
      if (waiters.length) waiters.shift()(data);
      else queue.push(data);
    });
    peer.accept();
    return {
      peer,
      read: () =>
        queue.length
          ? Promise.resolve(queue.shift())
          : new Promise((resolve) => waiters.push(resolve)),
    };
  }
  const a = await connect('/one');
  assert.deepEqual((await a.read()).members, ['a']);
  const b = await connect('/two');
  assert.deepEqual((await b.read()).members, ['a', 'b']);
  assert.deepEqual((await a.read()).members, ['a', 'b']);
  const c = await connect('/three');
  assert.deepEqual((await c.read()).members, ['c']);
  a.peer.send(JSON.stringify({ type: 'chat', text: 'hello' }));
  assert.deepEqual(await b.read(), { type: 'chat', from: 'a', text: 'hello' });
  a.peer.close(1000, 'leaving');
  assert.deepEqual((await b.read()).members, ['b']);
});

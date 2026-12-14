import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../06-build-and-slice-loop/pwa-kit.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

test('generate dimensions from three independent layouts', async () => {
  const sizes = [];
  const session = { async newContext({ viewport, deviceScaleFactor, serviceWorkers }) {
    assert.equal(deviceScaleFactor, 1);
    assert.equal(serviceWorkers, 'block');
    sizes.push(viewport);
    let current;
    return { close() {}, newPage: () => ({
      goto(url) { current = url; return { status: () => 200, request: () => ({ redirectedFrom: () => null }) }; },
      url: () => current, evaluate: () => true,
      screenshot() {
        const bytes = Buffer.alloc(24);
        Buffer.from('89504e470d0a1a0a', 'hex').copy(bytes);
        bytes.write('IHDR', 12);
        bytes.writeUInt32BE(viewport.width, 16);
        bytes.writeUInt32BE(viewport.height, 20);
        return bytes;
      },
    }) };
  } };
  const result = await api.capture(session, 'https://example.org/', async () => {});
  const manifest = readFileSync(new URL('../06-build-and-slice-loop/web-manifest-system.md', import.meta.url), 'utf8');
  const profile = JSON.parse(manifest.split('```json')[1].split('```')[0]);
  assert.deepEqual(result.map(x => x.entry), profile.screenshots);
  assert.equal(result.length, 3);
  assert.deepEqual(result.map(x => x.entry.sizes), sizes.map(v => v.width + 'x' + v.height));
  assert.equal(new Set(result.map(x => x.entry.src)).size, 3);
  assert.deepEqual(new Set(result.map(x => x.entry.form_factor)), new Set(['wide','narrow']));
});

test('a redirect cannot become a preview and its context closes', async () => {
  let closed = false;
  const browser = { newContext: () => ({
    close() { closed = true; },
    newPage: () => ({
      url: () => 'https://example.org/',
      goto: () => ({ status: () => 200, request: () => ({ redirectedFrom: () => ({}) }) }),
    }),
  }) };
  await assert.rejects(api.capture(browser, 'https://example.org/', assert.fail), /document/);
  assert.ok(closed);
});

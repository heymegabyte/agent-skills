import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(
  new URL('../08-deploy-and-runtime-verification/font-subsetting.md', import.meta.url),
  'utf8',
);
async function recipe() {
  const code = guide.split('```js\n')[1]?.split('\n```')[0];
  assert.ok(code, 'missing release validator');
  const serve = guide.split('```js\n')[4].split('\n```')[0];
  return import('data:text/javascript,' + encodeURIComponent(code + '\n' + serve));
}

function sample(size = 48) {
  const bytes = Buffer.alloc(size);
  bytes.write('wOF2');
  return {
    bytes,
    digest: createHash('sha256').update(bytes).digest('hex'),
    cmap: [65, 233, 0x2014, 0x1f600],
  };
}

test('required code points survive, including punctuation and supplementary characters', async () => {
  const { face } = await recipe();
  const input = sample();
  const asset = face('sora400', 'Aé—😀\n', input, true);
  assert.match(asset.css, /U\+41,U\+E9,U\+2014,U\+1F600/);
  assert.throws(() => face('sora400', 'Aé', { ...input, cmap: [65] }), /Missing/);
  assert.throws(() => face('sora400', 'e\u0301', input), /Missing/);
  assert.throws(() => face('sora400', '', input));
  assert.throws(() => face('unknown', 'A', input));
  assert.throws(() => face('sora400', 'A', { ...input, digest: 'stale' }));
});

test('byte changes revise the URL and only critical faces preload', async () => {
  const { face } = await recipe();
  const a = face('sora400', 'A', sample(), true);
  const b = face('sora400', 'A', sample(49));
  assert.notEqual(a.url, b.url);
  assert.ok(a.css.includes(a.url));
  assert.ok(a.preload.includes(a.url));
  assert.match(a.preload, /crossorigin/);
  assert.equal(b.preload, '');
});

test('count a repeated URL once and reject a release over 100000 bytes', async () => {
  const { face, manifest } = await recipe();
  const a = face('sora400', 'A', sample(100000));
  const b = face('mono400', 'A', sample(49));
  assert.equal(manifest([a, a]).size, 1);
  assert.throws(() => manifest([a, b]), /budget/);
  assert.throws(() => manifest([]));
});

test('delivery only serves released objects, with caching restricted to successes', async () => {
  const { face, manifest, serve } = await recipe();
  const a = face('grotesk700', 'A', sample());
  const files = manifest([a]);
  const get = async (key) => {
    assert.equal(key, a.url.slice(1));
    return { body: sample().bytes, size: 48 };
  };
  const ok = await serve({ get }, files, a.url);
  assert.equal(ok.headers.get('Content-Type'), 'font/woff2');
  assert.match(ok.headers.get('Cache-Control'), /immutable/);
  assert.equal((await ok.arrayBuffer()).byteLength, 48);
  for (const result of [
    await serve({ get: assert.fail }, files, '/fonts/other.woff2'),
    await serve({ get: async () => null }, files, a.url),
    await serve({ get: async () => ({ size: 47 }) }, files, a.url),
  ]) {
    assert.equal(result.ok, false);
    assert.equal(result.headers.get('Cache-Control'), 'no-store');
  }
});

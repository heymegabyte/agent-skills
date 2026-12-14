import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const guide = readFileSync(
  new URL('../06-build-and-slice-loop/web-manifest-system.md', import.meta.url),
  'utf8',
);
const block = (lang) => guide.split('```' + lang + '\n')[1].split('\n```')[0];
const manifest = JSON.parse(block('json'));

function png(width, height) {
  function chunk(name, data) {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length);
    out.write(name, 4, 'ascii');
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, -4)), out.length - 4);
    return out;
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.alloc((width + 1) * height))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

test('the published head and install assets pass the actual PWA gate', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'manifest-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function put(path, bytes) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
  put('index.html', '<html><head>' + block('html') + '</head><body>Example</body></html>');
  put(
    'offline.html',
    '<html lang="en"><head><title>Offline</title><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"></head><body><a href="/">Retry</a></body></html>',
  );
  put('sw.js', 'self.addEventListener("install", () => {});');
  put('site.webmanifest', block('json'));
  put('apple-touch-icon.png', png(180, 180));
  for (const asset of [
    ...manifest.icons,
    ...manifest.screenshots,
    ...manifest.shortcuts.flatMap((item) => item.icons),
  ]) {
    put(asset.src, png(...asset.sizes.split('x').map(Number)));
  }
  const tool = fileURLToPath(
    new URL('../15-site-generation/validate-pwa-kit.mjs', import.meta.url),
  );
  const run = () => spawnSync(process.execPath, [tool, root], { encoding: 'utf8' });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  put(manifest.screenshots[0].src, png(16, 16));
  assert.match(run().stderr, /declared sizes disagree/);
});

test('screenshots preserve form factor and icon purposes have separate artwork', () => {
  assert.equal(manifest.id, '/');
  assert.equal(manifest.start_url, '/');
  const mask = manifest.icons.find((icon) => icon.purpose === 'maskable');
  assert.ok(mask && !manifest.icons.some((i) => i.purpose !== 'maskable' && i.src === mask.src));
  const ratios = new Map();
  for (const shot of manifest.screenshots) {
    const [width, height] = shot.sizes.split('x').map(Number);
    assert.ok(
      shot.label.trim() && Math.min(width, height) >= 320 && Math.max(width, height) <= 3840,
    );
    assert.equal(width > height, shot.form_factor === 'wide');
    const ratio = width / height;
    assert.ok(Math.max(ratio, 1 / ratio) <= 2.3);
    if (ratios.has(shot.form_factor)) assert.equal(ratios.get(shot.form_factor), ratio);
    ratios.set(shot.form_factor, ratio);
  }
  assert.equal(ratios.size, 2);
});

test('serving check rejects stale identity, HTML fallback and failed responses', async () => {
  const { verifyManifest } = await import(
    'data:text/javascript,' + encodeURIComponent(block('js'))
  );
  const verify = (send) => verifyManifest('https://example.org/', manifest, send);
  const headers = { 'Content-Type': 'application/manifest+json; charset=utf-8' };
  await verify(async (url, init) => {
    assert.equal(String(url), 'https://example.org/site.webmanifest');
    assert.equal(init.redirect, 'error');
    assert.ok(init.signal instanceof AbortSignal);
    return new Response(block('json'), { headers });
  });
  for (const response of [
    new Response(JSON.stringify({ ...manifest, id: '/old' }), { headers }),
    new Response(block('json'), { headers: { 'Content-Type': 'text/html' } }),
    new Response('<html>', { headers }),
    new Response(block('json'), { headers, status: 503 }),
  ])
    await assert.rejects(verify(async () => response));
});

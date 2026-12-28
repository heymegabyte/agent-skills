import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import { PNG } from 'pngjs';
import { prepareImages } from '../15-site-generation/_blog-images.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'blog-assets-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'heroes');
  const pixel = (r) => PNG.sync.write({ width: 1, height: 1, data: Buffer.from([r, 0, 0, 255]) });
  return { root, dir, red: pixel(255), dark: pixel(254) };
}

async function serve(t, handler) {
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const url = 'http://127.0.0.1:' + server.address().port;
  return (name) => ({ slug: 'article', imageUrl: url + '/' + name });
}

test('no writes during preparation, same bytes reuse a public path, distinct colors survive', async (t) => {
  const { dir, red, dark } = fixture(t);
  let hits = 0;
  const post = await serve(t, (req, res) => {
    hits++;
    res.writeHead(200, { 'Content-Type': 'image/png' });
    res.end(req.url === '/dark' ? dark : red);
  });
  const result = await prepareImages(
    [{}, post('red.jpg'), post('same'), post('dark'), post('same')],
    dir,
  );
  assert.equal(hits, 3);
  assert.equal(existsSync(dir), false);
  const [empty, first, second, third, fourth] = result.heroes;
  assert.equal(empty, null);
  assert.equal(first, second);
  assert.equal(first, fourth);
  assert.notEqual(first, third);
  assert.ok(first.includes(createHash('sha256').update(red).digest('hex')));
  assert.match(first, /^\/images\/blog\/[^/]+\.png$/);
  await result.publish();
  await result.publish();
  assert.deepEqual(readFileSync(join(dir, basename(first))), red);
  assert.equal(readdirSync(dir).length, 2);
});

test('failed responses, wrong signatures, unsupported types and oversized streams abort preparation', async (t) => {
  const { dir, red } = fixture(t);
  const post = await serve(t, (req, res) => {
    if (req.url === '/missing') return res.writeHead(404).end(red);
    if (req.url === '/huge') return res.writeHead(200, { 'Content-Length': 20000000 }).end();
    if (req.url === '/stream')
      return res
        .writeHead(200, { 'Content-Type': 'image/png' })
        .end(Buffer.alloc(17 * 1024 * 1024));
    if (req.url === '/wrong') return res.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(red);
    if (req.url === '/html')
      return res.writeHead(200, { 'Content-Type': 'image/png' }).end('<html>');
    res
      .writeHead(200, { 'Content-Type': 'image/png' })
      .end(req.url === '/truncated' ? red.subarray(0, 40) : red);
  });
  for (const route of ['missing', 'wrong', 'html', 'truncated', 'huge', 'stream']) {
    await assert.rejects(prepareImages([post('good'), post(route)], dir));
    assert.equal(existsSync(dir), false);
  }
  await assert.rejects(prepareImages([{ imageUrl: 'data:text/plain,no' }], dir));
});

test('cleanup requires a prior generated reference with unchanged bytes', async (t) => {
  const { root, dir, red, dark } = fixture(t);
  const post = await serve(t, (req, res) => res.end(req.url === '/red' ? red : dark));
  const first = await prepareImages([post('red'), post('dark')], dir);
  await first.publish();
  const second = await prepareImages([post('dark')], dir);
  await assert.rejects(second.cleanup(first.heroes));
  await second.publish();
  const orphan = join(dir, basename(first.heroes[0]));
  const note = join(dir, 'keep.jpg');
  writeFileSync(note, red);
  await second.cleanup(['/images/blog/keep.jpg', '/images/blog/../keep.jpg']);
  assert.ok(existsSync(orphan));
  writeFileSync(orphan, dark);
  await second.cleanup(first.heroes);
  assert.deepEqual(readFileSync(orphan), dark);
  await assert.rejects(first.publish());
  rmSync(orphan);
  symlinkSync(note, orphan);
  await second.cleanup(first.heroes);
  assert.ok(existsSync(orphan));
  rmSync(orphan);
  writeFileSync(orphan, red);
  await second.cleanup([...first.heroes, ...first.heroes, null]);
  assert.equal(existsSync(orphan), false);
  assert.ok(existsSync(join(dir, basename(first.heroes[1]))));
  assert.deepEqual(readFileSync(note), red);
  assert.deepEqual(readdirSync(root), ['heroes']);
});

test('byte detection handles GIF without a filename, and publishing refuses a linked directory', async (t) => {
  const { root, dir } = fixture(t);
  const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64');
  const post = await serve(t, (_, res) =>
    res.writeHead(200, { 'content-type': 'image/gif; charset=binary' }).end(gif),
  );
  const plan = await prepareImages([post('asset?size=large')], dir);
  assert.match(plan.heroes[0], /\.gif$/);
  symlinkSync(root, dir, 'dir');
  await assert.rejects(plan.publish());
  assert.deepEqual(readdirSync(root), ['heroes']);
});

test('retiring the last image preserves other files without requiring new image data', async (t) => {
  const { dir, red } = fixture(t);
  const post = await serve(t, (_, res) => res.end(red));
  const first = await prepareImages([post('last')], dir);
  await first.publish();
  const without = await prepareImages([{ imageUrl: null }], dir);
  await without.publish();
  writeFileSync(join(dir, 'custom.png'), red);
  assert.equal(await without.cleanup(first.heroes), 1);
  assert.equal(await without.cleanup(first.heroes), 0);
  assert.deepEqual(readdirSync(dir), ['custom.png']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'site-assets-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (path, content) => {
    const p = join(root, path);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  };
  for (const name of [
    'favicon.ico',
    'favicon-16x16.png',
    'favicon-32x32.png',
    'apple-touch-icon.png',
    'android-chrome-192x192.png',
    'android-chrome-512x512.png',
    'safari-pinned-tab.svg',
    'site.webmanifest',
    'browserconfig.xml',
    'robots.txt',
    'sitemap.xml',
    'humans.txt',
    'og-image.png',
    '.well-known/security.txt',
  ])
    put(name, 'fixture');
  const run = (status) => {
    const path = fileURLToPath(
      new URL('../15-site-generation/validate-assets.mjs', import.meta.url),
    );
    const result = spawnSync(process.execPath, [path, root], { encoding: 'utf8' });
    assert.doesNotMatch(result.stderr, /TypeError|node:internal/);
    assert.equal(result.status, status, result.stdout + result.stderr);
    return result.stdout;
  };
  return { root, put, run };
}
test('required files must be in the intended directory with public HTML', (t) => {
  const { root, put, run } = fixture(t);
  run(1);
  put('index.html', '<h1>Home</h1>');
  run(0);
  renameSync(join(root, 'favicon.ico'), join(root, '.well-known/favicon.ico'));
  run(1);
  put('favicon.ico', '');
  run(1);
});
test('all active candidates matter including poster, preload, unquoted and social attributes', (t) => {
  const { put, run } = fixture(t);
  for (const tag of [
    '<video poster="missing.jpg" src="og-image.png"></video>',
    '<img srcset="missing.png 2x" src="og-image.png">',
    '<img src=missing.png>',
    '<link rel=preload as=image imagesrcset="og-image.png 1x, missing.png 2x">',
    '<meta property="og:image" content="/missing.png">',
    '<img src="https://app.example/missing.png">',
    '<object data="/missing.pdf"></object>',
  ]) {
    put('index.html', '<link rel=canonical href="https://app.example/">' + tag);
    run(1);
  }
});
test('resolve base paths, encoded names and CSS assets without counting template examples', (t) => {
  const { put, run } = fixture(t);
  put(
    'index.html',
    '<base href="/assets/"><link rel="stylesheet" href="css/theme.css"><img src="my%20photo.png"><img src="data:image/png;base64,YQ=="><!-- <img src="bad"> --><template><img src="missing"></template><script>let sample=\'<img src="absent">\'</script>',
  );
  put('assets/my photo.png', 'asset');
  put('assets/css/theme.css', '/*url(missing)*/.x{background:url("../my photo.png?rev=2")}');
  run(0);
  put('assets/css/theme.css', '@import "absent.css";');
  run(1);
  put('assets/css/theme.css', '.x{background:url(../lost.jpg)}');
  run(1);
});
test('external references are disclosed, not reported as checked locally', (t) => {
  const { put, run } = fixture(t);
  put('index.html', '<img src="//example.org/test.jpg">');
  assert.match(run(0), /1 external/);
});
test('quoted functional imports use the CSS file as their base and ignore content strings', (t) => {
  const { put, run } = fixture(t);
  put('index.html', '<link href="/css/main.css" rel="stylesheet">');
  put('css/main.css', '@import url("local.css");.note::before{content:"url(ignored.jpg)"}');
  put('css/local.css', 'body{display:block}');
  run(0);
  put('css/main.css', '@import url("missing.css");');
  run(1);
});
test('a same-origin social image resolves against its published origin', (t) => {
  const { put, run } = fixture(t);
  put(
    'index.html',
    '<link rel=canonical href="https://example.org/"><meta property=og:image content=https://example.org/og-image.png>',
  );
  run(0);
  put(
    'index.html',
    '<link rel=canonical href="https://example.org/"><meta property=og:image content=https://example.org/lost.png>',
  );
  run(1);
});

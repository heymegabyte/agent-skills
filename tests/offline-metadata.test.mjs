import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const offline =
  '<html><head><title>Offline</title><meta content="NOINDEX, follow" name="robots"></head><body>Offline</body></html>';
const publicPage = [
  '<title>' + 'A'.repeat(55) + '</title>',
  '<meta name="description" content="' + 'a'.repeat(130) + '">',
  ...[
    'robots',
    'theme-color',
    'application-name',
    'apple-mobile-web-app-title',
    'apple-mobile-web-app-capable',
    'mobile-web-app-capable',
    'twitter:title',
    'twitter:description',
    'twitter:image',
    'twitter:image:alt',
  ].map((name) => `<meta name="${name}" content="yes">`),
  '<meta name="twitter:card" content="summary_large_image">',
  ...['canonical', 'manifest', 'icon', 'apple-touch-icon'].map(
    (rel) => `<link rel="${rel}" href="/">`,
  ),
  ...[
    'type',
    'title',
    'description',
    'url',
    'site_name',
    'locale',
    'image',
    'image:secure_url',
    'image:type',
    'image:alt',
  ].map((key) => `<meta property="og:${key}" content="fixture">`),
  '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
  '<script type="application/ld+json">{"@context":"https://schema.org","@type":["WebSite","Organization","WebPage","BreadcrumbList"]}</script>',
].join('\n');

for (const name of ['validate-route-metadata', 'validate-jsonld-schema']) {
  test(name + ' only excludes the explicitly unindexed root fallback', (t) => {
    const root = mkdtempSync(join(tmpdir(), 'offline-metadata-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const script = fileURLToPath(
      new URL('../15-site-generation/' + name + '.mjs', import.meta.url),
    );
    const run = () => spawnSync(process.execPath, [script, root], { encoding: 'utf8' });
    const put = (file, text) => writeFileSync(join(root, file), text);
    put('offline.html', offline);
    assert.equal(run().status, 1, 'fallback alone cannot satisfy public checks');
    put('index.html', publicPage);
    const success = run();
    assert.equal(success.status, 0, success.stderr);
    assert.match(success.stdout, /1 (routes|pages)/);
    for (const invalid of [
      offline.replace('NOINDEX', 'index'),
      offline.replace('name=', 'data-name='),
      offline.replace('<meta', '<!-- <meta').replace('></head>', '> --></head>'),
    ]) {
      put('offline.html', invalid);
      assert.equal(run().status, 1, 'the directive must be real');
    }
    put('offline.html', offline);
    mkdirSync(join(root, 'nested'));
    put('nested/offline.html', offline);
    put('index.html', offline);
    const failed = run();
    assert.equal(failed.status, 1);
    assert.match(failed.stderr, /nested[/\\]offline.html/);
    assert.match(failed.stderr, /index.html/);
  });
}

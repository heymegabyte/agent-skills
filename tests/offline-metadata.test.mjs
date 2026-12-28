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
      offline.replace('<meta', 'Body text<meta'),
      offline.replace('<meta', '&nbsp;<meta'),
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

function build(t) {
  const root = mkdtempSync(join(tmpdir(), 'public-document-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return {
    put(file, text) {
      mkdirSync(join(root, file, '..'), { recursive: true });
      writeFileSync(join(root, file), text);
    },
    check(name, expected, manifest) {
      const script = fileURLToPath(
        new URL('../15-site-generation/validate-' + name + '.mjs', import.meta.url),
      );
      const result = spawnSync(
        process.execPath,
        [script, root, ...(manifest ? [join(root, manifest)] : [])],
        { encoding: 'utf8' },
      );
      assert.doesNotMatch(result.stderr, /TypeError|SyntaxError|node:internal/);
      assert.equal(result.status, expected, result.stderr + result.stdout);
    },
  };
}

test('head metadata ignores inert markup, rejects blank and duplicate values, and permits reordered attributes', (t) => {
  const { put, check } = build(t);
  const good = publicPage
    .replace('rel="canonical" href="/"', 'href = / data-x=">" rel=canonical')
    .replace('name="description" content=', 'name=description id=x content=');
  const prefix =
    '\uFEFF<!DOCTYPE html><!-- build --><html><head>\n&#32;&#x09;&NewLine;<noframes>Legacy</noframes>';
  put('index.html', prefix + good + '</head>');
  check('route-metadata', 0);
  for (const bad of [
    '<!--' + publicPage + '-->',
    '<template>' + publicPage + '</template>',
    'Text' + publicPage,
    '<head>Text' + publicPage,
    '<head></head><body>' + publicPage + '</body>',
    publicPage.replace('A'.repeat(55), ' '.repeat(55)),
    publicPage + '<link rel=canonical href=/two>',
    publicPage + '<meta name=description content=duplicate>',
    publicPage.replace('rel="icon" href="/"', 'rel=icon'),
  ]) {
    put('index.html', bad);
    check('route-metadata', 1);
  }
});

for (const name of ['route-metadata', 'jsonld-schema']) {
  test(name + ' accepts real graphs and rejects inert, empty or malformed structured data', (t) => {
    const { put, check } = build(t);
    const prefix = publicPage.split('<script')[0];
    const tag = (text) => '<script nonce="abc" type=application/ld+json>' + text + '</script>';
    for (const json of [
      '{"@context":"https://schema.org","@type":"Article"}',
      '[{"@type":["Article","Report"]}]',
      '{"@graph":[{"@type":"WebPage"}]}',
    ]) {
      put('index.html', prefix + tag(json));
      check(name, 0);
    }
    for (const json of [
      'null',
      '{}',
      '[]',
      '42',
      '{"@type":" "}',
      '{"@type":[42]}',
      '{"@graph":[]}',
      '{',
    ]) {
      put('index.html', prefix + tag(json));
      check(name, 1);
    }
    for (const html of [
      '<!--' + publicPage + '-->',
      '<template>' + publicPage + '</template>',
      '<noframes>' + publicPage + '</noframes>',
      '<plaintext>' + publicPage + '</plaintext>',
      '<script>' + publicPage + '</script>',
      tag('{"@type":"WebPage"}') + tag('null'),
    ]) {
      put('index.html', prefix + html);
      check(name, 1);
    }
  });
}

test('routes resolve relative to the page, including static files and manifest-only paths', (t) => {
  const { put, check } = build(t);
  const links = 'internal-links';
  check(links, 1);
  put('index.html', '<a href="guide/">Guide</a><a href="/guide.pdf">PDF</a>');
  put('guide/index.html', '<a href="../">Home</a><a href="?view=full">View</a>');
  put('guide.pdf', 'pdf');
  check(links, 0);
  put('index.html', '<noframes><a href=/bogus>Old</a></noframes><plaintext><a href=/lost>');
  check(links, 0);
  check(links, 1, 'routes.json');
  for (const value of ['{', '{}', '{"routes":[{}]}']) {
    put('routes.json', value);
    check(links, 1, 'routes.json');
  }
  put('routes.json', '{"routes":["/",{"path":"/extra"}]}');
  put('index.html', '<a href=/extra>Extra</a><!--<a href="/bogus">Ignore</a>-->');
  check(links, 0, 'routes.json');
  check(links, 1);
  put('index.html', '<a href = "/bogus">Broken</a>');
  check(links, 1);
  put('index.html', '<base href="/guide/"><a href="../guide.pdf">PDF</a>');
  check(links, 0);
  put(
    'index.html',
    '<link rel=canonical href="https://business.example/"><a href="https://business.example/lost">Missing</a>',
  );
  check(links, 1);
});

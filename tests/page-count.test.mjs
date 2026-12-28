import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..', '15-site-generation');
const cli = join(root, 'validate-page-count.mjs');
const base = ['index', 'about', 'services', 'contact'];

function fixture(t, pages = base) {
  const dir = mkdtempSync(join(tmpdir(), 'page-count-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const put = (name, data) => {
    const path = join(dir, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, typeof data === 'string' ? data : JSON.stringify(data));
  };
  const page = (name) => put('dist/' + name + '.html', '<main>' + name + '</main>');
  pages.forEach(page);
  function run(status, path = dir) {
    const result = spawnSync(process.execPath, [cli, path], { encoding: 'utf8' });
    const output = result.stdout + result.stderr;
    assert.equal(result.status, status, output);
    return output;
  }
  return { put, page, run, dir };
}

test('source identity is checked across research and legacy input shapes', (t) => {
  const { put, run } = fixture(t, [...base, 'extra']);
  for (const data of [
    { sitemap_urls: ['https://old.example/archive?from=home'] },
    { _original_urls: ['/archive'] },
    { urls: ['/archive/'] },
    { routes: [{ path: '/archive' }] },
    { pages: [{ url: '/archive' }] },
    { pages: { '/archive': {} } },
    { '/archive': { title: 'Archive' } },
    { routes: [], sitemap_urls: ['/archive'] },
  ]) {
    put('_scraped_content.json', data);
    assert.match(run(1), /\/archive/);
  }
});

test('aliases and duplicate source entries count once', (t) => {
  const { put, run, dir } = fixture(t, [...base, 'about/index']);
  put('_scraped_content.json', {
    urls: ['/', '/index.html', '/about/', '/about.html', '/about/index.html', '/about#team'],
  });
  assert.match(run(0, join(dir, 'dist')), /4 pages.*source=2/);
});

test('empty, hidden, linked and error outputs cannot complete the legacy floor', (t) => {
  const { put, dir, run } = fixture(t, ['index', 'about', 'services', '404', '.cache/contact']);
  put('dist/empty.html', '');
  symlinkSync('about.html', join(dir, 'dist/contact.html'));
  symlinkSync('.', join(dir, 'dist/loop'));
  assert.match(run(1), /contact/);
});

test('unrelated names cannot pass as required landing pages', (t) => {
  const { run } = fixture(t, ['index', 'about-us', 'network', 'contactless']);
  assert.match(run(1), /services/);
});

test('missing output and malformed inputs are operational errors', (t) => {
  const { put, page, run } = fixture(t, []);
  for (const name of base) put(name + '.html', 'source');
  assert.match(run(2), /dist/);
  base.forEach(page);
  for (const data of [
    '{',
    { routes: false },
    { pages: [null] },
    { urls: ['relative'] },
    { bogus: [] },
  ]) {
    put('_scraped_content.json', data);
    assert.match(run(2), /_scraped_content/);
  }
});

test('optional dates, namespace prefixes, CDATA and extension locations are supported', (t) => {
  const { put, run } = fixture(t);
  put('dist/sitemap.xml', '<urlset><url><loc>https://site.example/</loc></url></urlset>');
  run(0);
  put(
    'dist/sitemap.xml',
    '<s:urlset xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:i="urn:img"><s:url><s:loc><![CDATA[https://site.example/about/]]></s:loc><s:lastmod>2024-02-29T12:34:56Z</s:lastmod><i:loc>https://cdn.example/a.jpg</i:loc></s:url></s:urlset>',
  );
  run(0);
});

test('invalid dates, foreign origins and sitemap-only routes never pass', (t) => {
  const { put, run } = fixture(t);
  const home = '<loc>https://site.example/</loc>';
  for (const entry of [
    '',
    home + home,
    '<loc>https://site.example/phantom</loc>',
    home + '</url><url><loc>https://elsewhere.example/about</loc>',
    home + '<lastmod>2025-02-29</lastmod>',
    home + '<lastmod/>',
    home + '<lastmod>2025-02-01T25:90Z</lastmod>',
    home + '<lastmod>2024-01-01</lastmod>'.repeat(2),
  ]) {
    put('dist/sitemap.xml', '<urlset><url>' + entry + '</url></urlset>');
    assert.match(run(1), /sitemap.xml/);
  }
});

test('classified routes enforce additive floors, retirement and translated paths', (t) => {
  const paths = [...base, ...Array.from({ length: 7 }, (_, i) => 'work-' + i)];
  const { put, page, run } = fixture(t, paths);
  put('_org_type.json', { org_type: 'portfolio' });
  assert.match(run(2), /_url_inventory/);
  put('_scraped_content.json', { sitemap_urls: ['/about', '/retired'] });
  put('_url_inventory.json', [
    { url: '/about', classification: 'keep' },
    { url: '/retired', classification: '301' },
  ]);
  assert.match(run(1), /jewel/);
  page('new');
  run(0);
  put('_locales.json', { locales: ['en', 'es'] });
  assert.match(run(1), /\/es/);
  for (const path of [...paths, 'new']) page('es/' + path);
  run(0);
});

test('all documented category floors match the actual inventory reader', (t) => {
  const { put, run, dir } = fixture(t);
  const doc = readFileSync(join(root, 'page-set-expansion.md'), 'utf8');
  const codes = new Set();
  put('_url_inventory.json', []);
  for (const [, code, standard, jewels] of doc.matchAll(/^\| `([a-z]+)` \| (\d+) \| (\d+) \|/gm)) {
    put('_org_type.json', { org_type: code });
    run(1);
    const report = JSON.parse(readFileSync(join(dir, '_route_inventory_gap.json'), 'utf8'));
    assert.equal(report.summary.org_type, code);
    assert.deepEqual(report.summary.floor, { standard: Number(standard), jewels: Number(jewels) });
    codes.add(code);
  }
  assert.equal(codes.size, 9);
});

test('a partial classification or blank HTML cannot complete a build', (t) => {
  const { put, run } = fixture(t);
  put('dist/services.html', '  \n');
  assert.match(run(1), /Empty page/);
  put('dist/services.html', '<main>Services</main>');
  put('_scraped_content.json', { sitemap_urls: ['/absent'] });
  put('_url_inventory.json', []);
  assert.match(run(2), /classification for \/absent/);
});

test('sitemap declarations never fill an underbuilt classified inventory', (t) => {
  const { put, run } = fixture(t);
  put('_org_type.json', { org_type: 'portfolio' });
  put('_url_inventory.json', []);
  put(
    'dist/sitemap.xml',
    '<urlset>' +
      Array.from(
        { length: 7 },
        (_, i) => '<url><loc>https://site.example/item' + i + '</loc></url>',
      ).join('') +
      '</urlset>',
  );
  assert.match(run(1), /No built HTML/);
});

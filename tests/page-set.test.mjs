import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(
  new URL('../15-site-generation/validate-page-set-completeness.mjs', import.meta.url),
);
const origin = 'https://site.example';
const minimum = ['/', ...Array.from({ length: 10 }, (_, i) => '/p' + i)];
const spanish = minimum.map((r) => (r === '/' ? '/es' : '/es' + r));
const kept = [{ url: '/about', classification: 'keep' }];
function sitemap(paths) {
  return (
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    paths.map((p) => '<url><loc>' + origin + p + '</loc></url>').join('') +
    '</urlset>'
  );
}

function build(t, paths = minimum) {
  const dir = mkdtempSync(join(tmpdir(), 'page-set-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  function put(name, data) {
    writeFileSync(join(dir, name), typeof data === 'string' ? data : JSON.stringify(data));
  }
  mkdirSync(join(dir, 'dist'));
  for (const p of paths) {
    const folder = join(dir, 'dist', p);
    mkdirSync(folder, { recursive: true });
    put(join('dist', p, 'index.html'), '<!doctype html>');
  }
  put('_org_type.json', { org_type: 'portfolio' });
  put('_url_inventory.json', []);
  function run(status, args = [], mock = 'throw Error("unexpected fetch")') {
    const preload = 'globalThis.fetch = async (url, init) => {' + mock + '}';
    const result = spawnSync(
      process.execPath,
      [
        '--import',
        'data:text/javascript,' + encodeURIComponent(preload),
        cli,
        '--dir',
        dir,
        ...args,
      ],
      { encoding: 'utf8', timeout: 10000 },
    );
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stdout + result.stderr);
    const report = join(dir, '_route_inventory_gap.json');
    return existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) : null;
  }
  return { dir, run, put };
}

test('distinct retained paths and canonical aliases count once', (t) => {
  const { put, run } = build(t, [...minimum, '/about']);
  put('_url_inventory.json', [
    ...kept,
    { url: 'https://source.example/about/?ref=x#top', classification: 'keep' },
  ]);
  put('dist/sitemap.xml', sitemap(['/about/', '/about/index.html', '/about.html']));
  const report = run(0);
  assert.equal(report.summary.keep_count, 1);
  assert.equal(report.summary.deployed_count, 12);
});

test('each English route needs its own translation even when the locale meets its floor', (t) => {
  const { put, run } = build(t, [
    ...minimum,
    '/about',
    ...spanish.slice(1),
    '/es/extra',
    '/es/other',
  ]);
  put('_url_inventory.json', kept);
  put('_locales.json', { locales: ['en', 'es'] });
  const { missing } = run(1);
  assert.ok(missing.includes('/es/about'));
  assert.ok(missing.includes('/es'));
});

test('a surplus of translations cannot supply the English floor', (t) => {
  const { put, run } = build(t, [...minimum.slice(0, -1), ...spanish, '/es/extra']);
  put('_locales.json', { locales: ['es'] });
  const report = run(1);
  assert.equal(report.summary.expected_count, 22);
  assert.ok(report.missing.includes('__1_jewel_pages_missing_for_portfolio__'));
});

test('deduplicates locale aliases and mirrors the site root', (t) => {
  const { put, run } = build(t, [...minimum, ...spanish]);
  put('_locales.json', { locales: ['en', 'es', 'ES'] });
  const report = run(0);
  assert.deepEqual(report.summary.locales, ['en', 'es']);
  assert.equal(report.summary.per_locale_deployed.es, 11);
});

test('checks canonical floor routes and jewel briefs without double counting overlaps', (t) => {
  const { put, run } = build(t);
  put('_page_set_gap.json', { canonical_floor_routes: ['/', '/contact'] });
  put('_jewels.json', [{ route: '/about' }, { route: '/contact' }]);
  const report = run(1);
  assert.deepEqual(report.missing.sort(), ['/about', '/contact']);
  assert.equal(report.expected_routes.length, report.summary.expected_count);
});

test('sitemap extensions, comments, and symlinked pages do not pad the floor', (t) => {
  const { dir, put, run } = build(t, minimum.slice(1));
  symlinkSync(join(dir, 'dist', 'p0'), join(dir, 'dist', 'alias'), 'dir');
  put(
    'dist/sitemap.xml',
    '<urlset xmlns:image="urn:image"><url><loc>https://site.example/p1</loc><image:image><image:loc>https://site.example/image</image:loc></image:image></url><!--<loc>https://site.example/comment</loc>--></urlset>',
  );
  assert.equal(run(1).summary.deployed_count, 10);
});

test('live inventory accepts namespaced page locations and decodes XML entities', (t) => {
  const { put, run } = build(t, []);
  put('_url_inventory.json', [{ url: '/a&b', classification: 'keep' }]);
  const xml = sitemap([...minimum, '/a&amp;b'])
    .replaceAll('<loc>', '<s:loc xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9">')
    .replaceAll('</loc>', '</s:loc>');
  const report = run(
    0,
    ['--deployed-url', origin],
    'return new Response(' + JSON.stringify(xml) + ')',
  );
  assert.ok(report.deployed_routes.includes('/a&b'));
});

test('live evidence rejects foreign locations and failed cruft checks', (t) => {
  const { put, run } = build(t);
  put('_url_inventory.json', [{ url: '/retired', classification: '301' }]);
  const args = ['--deployed-url', origin];
  const mock = (xml, status) =>
    'if(String(url)==="' +
    origin +
    '/sitemap.xml")return new Response(' +
    JSON.stringify(xml) +
    ');' +
    status;
  assert.equal(
    run(0, args, mock(sitemap(minimum), 'return Response.redirect("https://site.example/",301)'))
      .pass_fail,
    'pass',
  );
  assert.deepEqual(
    run(1, args, mock(sitemap(minimum), 'return new Response("")')).cruft_still_serving,
    ['/retired'],
  );
  assert.match(
    run(1, args, mock(sitemap(minimum), 'throw Error("offline")')).errors.join(' '),
    /retired/,
  );
  assert.match(
    run(
      1,
      args,
      mock(
        sitemap(minimum).replace(origin, 'https://other.example'),
        'return Response.redirect("https://site.example/",301)',
      ),
    ).errors.join(' '),
    /origin/i,
  );
});

test('cruft from the built site fails even when absent from the crawler', (t) => {
  const { run } = build(t, [...minimum, '/home']);
  assert.deepEqual(run(1).cruft_still_serving, ['/home']);
});

test('invalid inputs cannot silently select the local build or an unrelated floor', (t) => {
  const { put, run } = build(t);
  run(2, ['--deployed-url']);
  run(2, ['--deployed-url', 'file:///site']);
  put('_org_type.json', { org_type: 'constructor' });
  run(2);
  put('_org_type.json', { org_type: 'portfolio' });
  put('_url_inventory.json', [{ classification: 'keep' }]);
  run(2);
  put('_url_inventory.json', []);
  put('_locales.json', { locales: ['en', '/bad'] });
  run(2);
});

test('retired aliases are checked at the original path, including trailing slash', (t) => {
  const { put, run } = build(t);
  put('_url_inventory.json', [
    { url: '/p0.html', classification: '301' },
    { url: '/p1/', classification: '301' },
  ]);
  const mock =
    'if(String(url)==="' +
    origin +
    '/sitemap.xml")return new Response(' +
    JSON.stringify(sitemap(minimum)) +
    ');if(["/p0.html","/p1/"].includes(new URL(url).pathname))return Response.redirect("https://site.example/",301);throw Error("wrong path");';
  const report = run(0, ['--deployed-url', origin], mock);
  assert.deepEqual(report.cruft_still_serving, []);
});

test('a missing location header or failed response cannot prove a redirect', (t) => {
  const { put, run } = build(t);
  put('_url_inventory.json', [{ url: '/gone', classification: '301' }]);
  for (const status of [301, 503]) {
    const mock =
      'if(String(url)==="' +
      origin +
      '/sitemap.xml")return new Response(' +
      JSON.stringify(sitemap(minimum)) +
      ');return new Response(null,{status:' +
      status +
      '});';
    assert.match(run(1, ['--deployed-url', origin], mock).errors.join(' '), /gone/);
  }
});

test('retained translations already in the inventory avoid a second locale prefix', (t) => {
  const { put, run } = build(t, [...minimum, ...spanish, '/about', '/es/about']);
  put('_url_inventory.json', [...kept, { url: '/es/about', classification: 'keep' }]);
  put('_locales.json', { locales: ['en', 'es'] });
  const report = run(0);
  assert.equal(report.summary.keep_count, 1);
  assert.ok(!report.expected_routes.includes('/es/es/about'));
});

test('English-prefixed pages cannot fill the default floor', (t) => {
  const { put, run } = build(t, [...minimum.slice(1), '/en', '/en/contact']);
  put('_locales.json', { locales: [] });
  const report = run(1);
  assert.deepEqual(report.summary.locales, ['en']);
  assert.match(report.errors.join(' '), /\/en\/contact/);
  assert.ok(report.missing.includes('__1_jewel_pages_missing_for_portfolio__'));
});

test('research locale strategies require full mirrors only when requested', (t) => {
  const { put, run } = build(t);
  const locales = {
    primary_locale: 'en',
    secondary_locales: [{ code: 'es' }, { code: 'fr', translation_strategy: 'none' }],
    translation_strategy: 'full_route_alt',
  };
  put('_locales.json', locales);
  const report = run(1);
  assert.deepEqual(report.summary.locales, ['en', 'es']);
  assert.ok(report.missing.includes('/es/p1'));
  put('_locales.json', { ...locales, translation_strategy: 'hreflang_only' });
  assert.deepEqual(run(0).summary.locales, ['en']);
});

test('an explicit translation map pairs localized slugs in both directions', (t) => {
  const { put, run } = build(t, [...minimum, ...spanish, '/contact', '/es/contacto']);
  put('_url_inventory.json', [{ url: '/es/contacto', classification: 'keep' }]);
  const pair = { en: '/contact', es: '/es/contacto' };
  put('_locales.json', { locales: ['en', 'es'], hreflang_pairs: [pair] });
  const report = run(0);
  assert.ok(report.expected_routes.includes('/es/contacto'));
  assert.ok(report.expected_routes.includes('/contact'));
  put('_locales.json', {
    locales: ['en', 'es'],
    hreflang_pairs: [pair, { en: '/p0', es: '/es/contacto' }],
  });
  run(2);
});

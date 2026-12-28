import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { deflateSync, crc32 } from 'node:zlib';

function chunk(name, bytes) {
  const data = Buffer.concat([Buffer.from(name), bytes]);
  const out = Buffer.alloc(data.length + 8);
  out.writeUInt32BE(bytes.length);
  data.copy(out, 4);
  out.writeUInt32BE(crc32(data), out.length - 4);
  return out;
}
function png(w, h = w) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w);
  header.writeUInt32BE(h, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.alloc((4 * w + 1) * h))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
function ico() {
  const dir = Buffer.alloc(54);
  dir.writeUInt16LE(1, 2);
  dir.writeUInt16LE(3, 4);
  const parts = [dir];
  let start = 54;
  for (const [index, n] of [16, 32, 48].entries()) {
    const offset = 6 + 16 * index;
    const data = png(n);
    dir[offset] = dir[offset + 1] = n;
    dir.writeUInt32LE(data.length, offset + 8);
    dir.writeUInt32LE(start, offset + 12);
    start += data.length;
    parts.push(data);
  }
  return Buffer.concat(parts);
}
const head =
  '<head><meta content="#000000" name="theme-color"><meta content=yes name=apple-mobile-web-app-capable><meta content=yes name=mobile-web-app-capable><link href="/site.webmanifest" rel=manifest><link href="/apple-touch-icon.png" rel=apple-touch-icon></head>';
const fallback =
  '<html lang="en"><head><title>Offline</title><meta name=robots content=noindex><meta name=viewport content="width=device-width"></head><body><h1>Offline</h1><p>Reconnect to retry.</p><a href="/">Home</a></body></html>';
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'site-pwa-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dist = join(root, 'dist');
  mkdirSync(dist);
  function put(name, data) {
    writeFileSync(join(dist, name), data);
  }
  function run(tool, status) {
    const path = fileURLToPath(
      new URL('../15-site-generation/validate-' + tool + '.mjs', import.meta.url),
    );
    const r = spawnSync(process.execPath, [path, root], { encoding: 'utf8' });
    assert.doesNotMatch(r.stderr, /TypeError|node:internal|RangeError/);
    assert.equal(r.status, status, r.stdout + r.stderr);
  }
  const manifest = {
    name: 'Example',
    short_name: 'App',
    description: 'Install Example',
    scope: '/',
    start_url: '/',
    theme_color: '#000000',
    background_color: '#000000',
    lang: 'en',
    display: 'standalone',
    icons: [
      { src: 'android-chrome-192x192.png', sizes: '192x192' },
      { src: '/android-chrome-512x512.png', sizes: '512x512' },
      { src: 'maskable-icon.png', sizes: '512x512', purpose: 'maskable' },
    ],
    screenshots: ['narrow', 'wide', 'narrow'].map((form_factor, i) => ({
      form_factor,
      src: '/screen' + i + '.png',
    })),
    shortcuts: [
      { name: 'Page', url: '/page' },
      { name: 'Other', url: '/other' },
    ],
  };
  function save(m = manifest) {
    put('site.webmanifest', JSON.stringify(m));
  }
  save();
  put('sw.js', 'self.addEventListener("fetch", event => {});');
  put('offline.html', fallback);
  put('index.html', head);
  for (const n of [16, 32, 192, 512])
    put((n < 100 ? 'favicon-' : 'android-chrome-') + n + 'x' + n + '.png', png(n));
  put('favicon.ico', ico());
  put('apple-touch-icon.png', png(180));
  put('maskable-icon.png', png(512));
  put(
    'browserconfig.xml',
    '<browserconfig><msapplication><tile><square150x150logo src="/mstile-150x150.png"/></tile></msapplication></browserconfig>',
  );
  put('mstile-150x150.png', png(150));
  put(
    'safari-pinned-tab.svg',
    '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h10v10Z"/></svg>',
  );
  for (const [i, { form_factor }] of manifest.screenshots.entries())
    put('screen' + i + '.png', form_factor === 'wide' ? png(640, 360) : png(360, 640));
  return {
    dist,
    manifest,
    save,
    put,
    pwa: (status) => run('pwa-kit', status),
    icons: (status) => run('favicon-set', status),
  };
}
test('kit accepts active head tags and real icon containers', (t) => {
  const { pwa, icons } = fixture(t);
  pwa(0);
  icons(0);
});
test('favicon files need valid bytes and maskable references', (t) => {
  const { put, icons, save, manifest } = fixture(t);
  put('favicon.ico', Buffer.alloc(150));
  icons(1);
  put('favicon.ico', ico());
  put('favicon-16x16.png', png(16).subarray(0, 24));
  icons(1);
  const broken = png(16);
  broken[45] ^= 1;
  put('favicon-16x16.png', broken);
  icons(1);
  put('favicon-16x16.png', png(16));
  put('maskable-icon.png', Buffer.alloc(0));
  icons(1);
  put('maskable-icon.png', png(512));
  manifest.icons[2].src = 'missing.png';
  save();
  icons(1);
});
test('malformed and out-of-scope manifests cannot pass even without public HTML', (t) => {
  const { pwa, save, manifest, dist } = fixture(t);
  rmSync(join(dist, 'index.html'));
  save(null);
  pwa(1);
  save();
  pwa(1);
  for (const m of [{ icons: [null] }, { screenshots: [null, null, null] }]) {
    save({ ...manifest, ...m });
    pwa(1);
  }
});
test('asset references, screenshot coverage, start URLs and purpose tokens matter', (t) => {
  const { pwa, save, manifest } = fixture(t);
  for (const patch of [
    { start_url: 'https://other.example/' },
    { scope: '/app/' },
    { name: ' ' },
    { shortcuts: [{ name: 'A', url: 'https://other.example/' }] },
    { screenshots: manifest.screenshots.map((x) => ({ ...x, src: '/missing.png' })) },
  ]) {
    save({ ...manifest, ...patch });
    pwa(1);
  }
  for (const patch of [{ purpose: 'not-maskable' }, { src: 'missing.png' }, { sizes: '192x192' }]) {
    save({
      ...manifest,
      icons: [...manifest.icons.slice(0, 2), { ...manifest.icons[2], ...patch }],
    });
    pwa(1);
  }
});
test('offline resources and active manifest references are verified', (t) => {
  const { put, pwa } = fixture(t);
  for (const html of [
    head.replace('/site.webmanifest', '/absent.webmanifest'),
    '<!--' + head + '-->',
    head.replace('/apple-touch-icon.png', '/bad.png'),
  ]) {
    put('index.html', html);
    pwa(1);
  }
  put('index.html', head);
  for (const html of [
    '',
    fallback.replace('noindex', 'index'),
    fallback + '<img src="/external.png">',
    fallback + '<style>body{background:url(https://example.org/x)}</style>',
    fallback + '<script src=/app.js></script>',
  ]) {
    put('offline.html', html);
    pwa(1);
  }
  put('offline.html', fallback);
  put('sw.js', '  ');
  pwa(1);
});
test('otherwise valid conventional head cannot hide invalid resources', (t) => {
  const { pwa, save, manifest, put } = fixture(t);
  put(
    'index.html',
    '<head><meta name="theme-color" content="#000000"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><link rel="manifest" href="/site.webmanifest"><link rel="apple-touch-icon" href="/apple-touch-icon.png"></head>',
  );
  pwa(0);
  save({
    ...manifest,
    icons: [...manifest.icons.slice(0, 2), { ...manifest.icons[2], purpose: 'not-maskable' }],
  });
  pwa(1);
  save();
  put('sw.js', '');
  pwa(1);
});

test('the actual generation example satisfies both validators after substitution', (t) => {
  const { put, pwa, icons } = fixture(t);
  const prompt = readFileSync(
    new URL('../15-site-generation/build-prompts.md', import.meta.url),
    'utf8',
  );
  const sample = prompt.split('### PWA Manifest')[1].split('```json')[1].split('```')[0];
  const fields = {
    businessName: 'Example',
    shortName: 'App',
    description: 'Example application',
    lang: 'en',
    brand_primary: '#000000',
    brand_background: '#111111',
  };
  const populated = sample.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    assert.ok(fields[key], key);
    return fields[key];
  });
  put('site.webmanifest', populated);
  pwa(0);
  icons(0);
});

test('fallback dependencies, duplicate page links and invalid JavaScript are rejected', (t) => {
  const { put, pwa } = fixture(t);
  for (const asset of [
    '<link rel=stylesheet href=/base.css>',
    '<style>@import "/font.css";</style>',
    '<script src="/missing.js"></script>',
    '<picture><source srcset="/photo.png 2x"></picture>',
  ]) {
    put('offline.html', fallback + asset);
    pwa(1);
  }
  put('offline.html', fallback);
  put('index.html', head.replace('</head>', '<link rel=manifest href="/site.webmanifest"></head>'));
  pwa(1);
  put('index.html', head);
  put('sw.js', 'self.addEventListener(');
  pwa(1);
});

test('only the explicitly unindexed root offline page is exempt', (t) => {
  const { dist, pwa } = fixture(t);
  mkdirSync(join(dist, 'nested'));
  writeFileSync(join(dist, 'nested/offline.html'), fallback);
  pwa(1);
  writeFileSync(
    join(dist, 'nested/offline.html'),
    head.replace('/site.webmanifest', 'site.webmanifest'),
  );
  pwa(1);
  writeFileSync(join(dist, 'nested/offline.html'), head);
  pwa(0);
});
test('malformed lists and wrong file types are reported without exceptions', (t) => {
  const { put, pwa, icons, save, manifest } = fixture(t);
  pwa(0);
  for (const m of [
    { icons: [null] },
    { screenshots: [null, null, null] },
    { shortcuts: [null] },
    { shortcuts: [{ name: 'A', url: '/', icons: {} }] },
  ]) {
    save({ ...manifest, ...m });
    pwa(1);
  }
  save();
  put('browserconfig.xml', '<!-- <square150x150logo src="/mstile-150x150.png"/> -->');
  icons(1);
  put('sw.js', '// not a service worker');
  pwa(1);
});

test('offline recovery must navigate home without a forced refresh', (t) => {
  const { put, pwa } = fixture(t);
  for (const html of [
    fallback.replace('href="/"', 'href="#"'),
    fallback.replace('href="/"', 'href="./"'),
    fallback.replace('href="/"', 'download href="/"'),
    fallback.replace('</head>', '<meta http-equiv="Refresh" content="0"></head>'),
  ]) {
    put('offline.html', html);
    pwa(1);
  }
});

for (const field of ['start_url', 'shortcuts']) {
  test(field + ' cannot enter manifest scope through percent decoding', (t) => {
    const { manifest, save, pwa } = fixture(t);
    const base = { ...manifest, scope: '/app/', start_url: '/app/home', shortcuts: [] };
    for (const url of ['/app%2Fpage', '/%61pp/page', '/app/../outside', '//other.example/app/']) {
      save({ ...base, [field]: field === 'start_url' ? url : [{ name: 'Launch', url }] });
      pwa(1);
    }
  });
}

test('manifest navigation preserves encoded prefixes and resolves local asset filenames', (t) => {
  const { manifest, save, put, pwa } = fixture(t);
  put('screen one.png', png(360, 640));
  manifest.screenshots[0].src = 'screen%20one.png';
  for (const [scope, start_url] of [
    ['/app%2F', '/app%2Fpage?x=1#intro'],
    ['/app', '/application'],
    ['/app/?v=1', './app/deep/../start'],
    ['/site.webmanifest', '?launch=1'],
  ]) {
    save({ ...manifest, scope, start_url, shortcuts: [{ name: 'Open', url: start_url }] });
    pwa(0);
  }
});

test('encoded scope does not admit decoded paths or malformed file references', (t) => {
  const { manifest, save, pwa } = fixture(t);
  save({ ...manifest, scope: '/app%2F', start_url: '/app/page', shortcuts: [] });
  pwa(1);
  manifest.screenshots[0].src = '/bad%escape.png';
  save();
  pwa(1);
});

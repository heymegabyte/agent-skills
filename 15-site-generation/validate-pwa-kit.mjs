#!/usr/bin/env node
// Usage: node validate-pwa-kit.mjs <build-dir>
// Static project profile. Registration, offline navigation and updates require browser tests.
import { spawnSync } from 'node:child_process';
import { inspectDocument, isOfflineFallback } from './_offline-document.mjs';
import { resources, origin, nonblank, tokens, pngSize } from './_pwa-resources.mjs';
const { dist, files, read, manifest: m, manifestPath, pathFor, navigationPath, image, fail, finish } =
  resources();
for (const key of [
  'name',
  'short_name',
  'description',
  'start_url',
  'scope',
  'display',
  'theme_color',
  'background_color',
  'lang',
]) {
  if (!nonblank(m[key])) fail('Manifest needs nonempty ' + key);
}
const scope = navigationPath(m.scope);
if (!scope) fail('Invalid or cross-origin scope');
function inScope(value, label) {
  const path = navigationPath(value);
  if (!path || !scope || !path.startsWith(scope))
    fail(label + ': URL missing, cross-origin or outside scope');
}
inScope(m.start_url, 'start_url');
if (!['standalone', 'minimal-ui', 'fullscreen'].includes(m.display))
  fail('Use a supported app display mode');
if (m.prefer_related_applications === true) fail('Manifest prefers a related app');
const forms = new Set();
const screens = new Set();
for (const [i, entry] of (Array.isArray(m.screenshots) ? m.screenshots : []).entries()) {
  const label = 'screenshots[' + i + ']';
  image(entry, label);
  const path = pathFor(entry?.src);
  if (path) screens.add(path);
  if (!['narrow', 'wide'].includes(entry?.form_factor)) fail(label + ': expected narrow or wide');
  else forms.add(entry.form_factor);
}
if (screens.size < 3 || forms.size !== 2)
  fail('Need three distinct screenshot paths including narrow and wide');
if (m.shortcuts !== undefined && !Array.isArray(m.shortcuts)) fail('shortcuts must be an array');
const shortcuts = Array.isArray(m.shortcuts) ? m.shortcuts : [];
if (shortcuts.length < 2)
  console.warn('Consider two useful shortcuts when supported by actual routes.');
for (const [i, item] of shortcuts.entries()) {
  const label = 'shortcuts[' + i + ']';
  if (!nonblank(item?.name)) fail(label + ': missing name');
  inScope(item?.url, label);
  if (item?.icons !== undefined && !Array.isArray(item.icons)) fail(label + ': invalid icons');
  else for (const icon of item?.icons ?? []) image(icon, label);
}

const worker = read('/sw.js')?.toString('utf8');
if (worker !== undefined) {
  if (!worker.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '').trim()) fail('Empty service worker');
  else if (
    spawnSync(process.execPath, ['--input-type=module', '--check'], {
      input: worker,
      timeout: 10000,
    }).status !== 0
  )
    fail('Service worker syntax check failed');
}

function checkCSS(value) {
  const css = value.replace(/\/\*[\s\S]*?\*\//g, '');
  if (/@import\b/i.test(css)) fail('Offline page imports CSS');
  for (const [, url] of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
    if (!/^(data:|#)/i.test(url.trim())) fail('Offline page loads a CSS resource');
  }
}
const offline = read('/offline.html');
if (offline) {
  if (offline.length > 30 * 1024) fail('Offline page exceeds 30 KiB');
  if (!isOfflineFallback(dist, files.get('/offline.html')))
    fail('Offline page needs robots noindex');
  const { head, elements, textNodes } = inspectDocument(offline.toString('utf8'));
  if (
    !head.get('title') ||
    !head.get('meta:viewport') ||
    !elements.some((e) => e.name === 'html' && nonblank(e.attrs.get('lang')))
  )
    fail('Offline page needs title, viewport and document language');
  // A fallback keeps the requested URL. Relative paths can strand nested routes.
  const home = elements.some(
    ({ name, attrs }) =>
      name === 'a' &&
      attrs.get('href')?.trim() === '/' &&
      !attrs.has('download') &&
      !attrs.has('hidden'),
  );
  if (!textNodes.length || !home) fail('Offline page needs content and a home link to /');
  for (const { name, attrs, text } of elements) {
    if (name === 'meta' && attrs.get('http-equiv')?.trim().toLowerCase() === 'refresh')
      fail('Offline fallback must not refresh automatically');
    if (name === 'style') checkCSS(text);
    if (attrs.has('style')) checkCSS(attrs.get('style'));
    if (
      name === 'script' &&
      !['application/ld+json', 'application/json'].includes(attrs.get('type'))
    )
      fail('Offline fallback must work without scripts');
    if (
      name === 'link' &&
      tokens(attrs.get('rel')).some((token) =>
        [
          'stylesheet',
          'preload',
          'modulepreload',
          'icon',
          'manifest',
          'prefetch',
          'apple-touch-icon',
        ].includes(token),
      ) &&
      !/^data:/i.test(attrs.get('href') ?? '')
    )
      fail('Offline fallback depends on a linked file');
    if (name === 'base' || [...attrs.keys()].some((key) => /^on[a-z]+$/i.test(key)))
      fail('Offline fallback contains a base URL or event handler');
    for (const key of [
      'src',
      'poster',
      'srcset',
      ...(name === 'object' ? ['data'] : []),
      ...(['image', 'use'].includes(name) ? ['href', 'xlink:href'] : []),
    ]) {
      if (attrs.has(key) && (key === 'srcset' || !/^(data:|#)/i.test(attrs.get(key).trim())))
        fail('Offline page has external ' + name + ' ' + key);
    }
  }
}

let pages = 0;
for (const [path, file] of files) {
  if (!/\.html?$/i.test(path) || isOfflineFallback(dist, file)) continue;
  pages++;
  const raw = read(path);
  if (!raw) continue;
  const { head, base, elements } = inspectDocument(raw.toString('utf8'));
  if (!head.get('meta:theme-color')) fail(path + ': missing theme-color');
  for (const name of ['apple-mobile-web-app-capable', 'mobile-web-app-capable']) {
    if (head.get('meta:' + name)?.toLowerCase() !== 'yes') fail(path + ': missing ' + name);
  }
  let page;
  try {
    const site = new URL(head.get('link:canonical') || '/', origin).origin;
    page = new URL(path, site);
    if (base !== undefined) page = new URL(base, page);
    if (page.origin !== site) throw Error();
  } catch {
    fail(path + ': invalid or external document base');
    continue;
  }
  const links = elements.filter(
    (e) => e.name === 'link' && tokens(e.attrs.get('rel')).includes('manifest'),
  );
  if (links.length !== 1 || pathFor(head.get('link:manifest'), page) !== manifestPath)
    fail(path + ': expected one link to ' + manifestPath);
  const touch = pathFor(head.get('link:apple-touch-icon'), page);
  const dims = touch && pngSize(read(touch, path + ' touch icon'));
  if (!dims || dims[0] !== 180 || dims[1] !== 180) fail(path + ': invalid 180px Apple touch icon');
}
if (!pages) fail('No public HTML pages');
finish('PWA kit');

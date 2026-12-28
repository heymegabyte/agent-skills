#!/usr/bin/env node
// Usage: node validate-assets.mjs <dist-dir>
// Check static files only. Exercise redirects and external resources on the running build.
import { readFileSync, statSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import {
  buildFiles,
  inspectDocument,
  isOfflineFallback,
  imageSources,
} from './_offline-document.mjs';

const DIST = resolve(process.argv[2] || 'dist');
const paths = statSync(DIST, { throwIfNoEntry: false })?.isDirectory() ? buildFiles(DIST) : [];
const files = new Map(paths.map((file) => [relative(DIST, file).split(sep).join('/'), file]));
const present = (path) => files.has(path) && statSync(files.get(path)).size > 0;

const MANDATORY_FILES = [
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
];

const EXTERNAL_HOST_ALLOWLIST = [
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'googletagmanager.com',
  'www.google-analytics.com',
  'www.googletagmanager.com',
  'analytics.google.com',
  'region1.google-analytics.com',
  'us-assets.i.posthog.com',
  'us.i.posthog.com',
  'app.posthog.com',
  'browser.sentry-cdn.com',
  'www.google.com',
  'maps.googleapis.com',
  'www.googleadservices.com',
  'connect.facebook.net',
  'static.cloudflareinsights.com',
  'challenges.cloudflare.com',
  'microlink.io',
  'res.cloudinary.com',
  'images.pexels.com',
  'videos.pexels.com',
  'cdn.shopify.com',
];

const failures = [];
const external = new Set();
const unknown = new Set();
const checked = new Set();
const origin = 'https://static.invalid';
for (const name of [...MANDATORY_FILES, '.well-known/security.txt']) {
  if (!present(name)) failures.push('Missing or empty required file: ' + name);
}

function check(ref, page, base, site) {
  if (typeof ref !== 'string') return;
  const value = ref.trim();
  if (!value) {
    failures.push(page + ': empty resource URL');
    return;
  }
  if (value.startsWith('#') || /^(?:data|blob):/i.test(value)) return;
  let url, path;
  try {
    url = new URL(value, base);
    if (!['http:', 'https:'].includes(url.protocol)) throw Error();
    if (url.origin !== site) {
      external.add(url.href);
      if (
        !EXTERNAL_HOST_ALLOWLIST.some(
          (host) => url.hostname === host || url.hostname.endsWith('.' + host),
        )
      )
        unknown.add(url.hostname);
      return;
    }
    path = decodeURIComponent(url.pathname.slice(1));
  } catch {
    failures.push(page + ': invalid resource URL');
    return;
  }
  const key = page + '\n' + path;
  if (checked.has(key)) return;
  checked.add(key);
  if (!present(path)) failures.push(page + ': missing or empty local resource /' + path);
}
function cssRefs(css, emit) {
  const pattern =
    /\/\*[\s\S]*?\*\/|(?:@import\s*(?=["'])|url\(\s*)(?:"([^"]*)"|'([^']*)'|([^\s)"']+))|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/gi;
  for (const [token, double, single, bare] of css.matchAll(pattern)) {
    if (token.startsWith('/*')) continue;
    emit(double ?? single ?? bare);
  }
}
const loadRelations = new Set([
  'stylesheet',
  'icon',
  'apple-touch-icon',
  'apple-touch-icon-precomposed',
  'preload',
  'modulepreload',
  'manifest',
  'mask-icon',
  'prefetch',
]);
let pages = 0,
  styles = 0;
for (const [page, file] of files) {
  if (!/\.(?:html?|css)$/i.test(page)) continue;
  const content = readFileSync(file, 'utf8');
  const pathname = '/' + page.split('/').map(encodeURIComponent).join('/');
  if (/\.css$/i.test(page)) {
    styles++;
    cssRefs(content, (ref) => check(ref, page, new URL(pathname, origin), origin));
    continue;
  }
  if (!isOfflineFallback(DIST, file)) pages++;
  if (!content.trim()) failures.push(page + ': empty HTML');
  const { head, base, elements } = inspectDocument(content);
  let site, document;
  try {
    site = new URL(head.get('link:canonical') || '/', origin).origin;
    document = new URL(pathname, site);
    if (base !== undefined) document = new URL(base, document);
  } catch {
    failures.push(page + ': invalid document base');
    continue;
  }
  const emit = (ref) => check(ref, page, document, site);
  for (const { name, attrs, text } of elements) {
    if (name === 'style') cssRefs(text, emit);
    if (attrs.has('style')) cssRefs(attrs.get('style'), emit);
    if (
      ['img', 'source', 'track', 'video', 'audio', 'script', 'embed', 'iframe', 'input'].includes(
        name,
      )
    )
      emit(attrs.get('src'));
    if (name === 'video') emit(attrs.get('poster'));
    if (name === 'object') emit(attrs.get('data'));
    if (name === 'image' || name === 'use') emit(attrs.get('href') ?? attrs.get('xlink:href'));
    if (
      name === 'link' &&
      (attrs.get('rel') ?? '')
        .toLowerCase()
        .split(/\s+/)
        .some((token) => loadRelations.has(token))
    )
      emit(attrs.get('href'));
    if (
      name === 'meta' &&
      /^(?:og:(?:image|video|audio)(?::(?:secure_url|url))?|twitter:image(?::src)?)$/i.test(
        attrs.get('property') ?? attrs.get('name') ?? '',
      )
    )
      emit(attrs.get('content'));
    if (['img', 'source', 'link'].includes(name)) {
      const set = attrs.get(name === 'link' ? 'imagesrcset' : 'srcset');
      if (set !== undefined) for (const candidate of imageSources(set)) emit(candidate);
      if (name === 'img' && !attrs.has('src') && !set?.trim())
        failures.push(page + ': image has no active source');
    }
  }
}
if (!pages) failures.push('No public HTML pages');
for (const host of unknown) console.warn('Verify external host: ' + host);
console.log(
  'Assets: ' +
    pages +
    ' public pages, ' +
    styles +
    ' stylesheets, ' +
    checked.size +
    ' local references, ' +
    external.size +
    ' external URLs requiring runtime checks',
);
if (failures.length) {
  console.error(failures.length + ' asset failures: ' + failures.slice(0, 30).join('\n'));
  process.exitCode = 1;
}

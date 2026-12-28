#!/usr/bin/env node
// Usage: node validate-favicon-set.mjs <build-dir>
import { resources, icoSizes, pngSize } from './_pwa-resources.mjs';
const { read, fail, finish, pathFor } = resources();
for (const [file, size] of Object.entries({
  'favicon-16x16.png': 16,
  'favicon-32x32.png': 32,
  'apple-touch-icon.png': 180,
  'android-chrome-192x192.png': 192,
  'android-chrome-512x512.png': 512,
  'mstile-150x150.png': 150,
})) {
  const dims = pngSize(read('/' + file));
  if (!dims || dims[0] !== size || dims[1] !== size)
    fail(file + ': expected valid ' + size + 'px square PNG');
}
const ico = icoSizes(read('/favicon.ico'));
if (!ico || ![16, 32, 48].every((n) => ico.has(n)))
  fail('favicon.ico needs valid 16, 32 and 48px frames');
const svg = read('/safari-pinned-tab.svg')
  ?.toString('utf8')
  .replace(/<!--[\s\S]*?-->/g, '');
if (!/<svg[\s>]/i.test(svg)) fail('Missing SVG root for pinned tab');
const xml = read('/browserconfig.xml')
  ?.toString('utf8')
  .replace(/<!--[\s\S]*?-->/g, '');
const tile = xml?.match(/<square150x150logo(?=\s)[^>]*?\ssrc\s*=\s*["']([^"']+)["']/i)?.[1];
if (pathFor(tile) !== '/mstile-150x150.png')
  fail('browserconfig.xml must reference the 150px tile');
finish('Favicon kit');

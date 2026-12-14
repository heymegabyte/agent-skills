#!/usr/bin/env node
/**
 * node validate-page-count.mjs [build-dir or build-dir/dist]
 * Offline check of static HTML coverage. Classified builds also run the
 * organization and language gate. Exit 0 passes, 1 reports gaps, 2 rejects input.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { SaxesParser } from 'saxes';

const label = '[validate-page-count]';
const inventory = '_url_inventory.json';
const scraped = '_scraped_content.json';

function canonical(path) {
  return path.replace(/\/+$/, '').replace(/\/index\.html$|\.html$/, '') || '/';
}

function pageUrl(value, absolute = false) {
  if (
    typeof value !== 'string' ||
    !/^(?:https?:\/\/|\/(?!\/))/i.test(value) ||
    /[\\\r\n]/.test(value)
  )
    throw Error('Expected an HTTP(S) URL or an absolute path');
  const url = new URL(value, absolute ? undefined : 'https://source.example');
  if (url.username || url.password) throw Error('Unexpected URL credentials');
  return url;
}

function builtRoutes(dist, errors) {
  const pages = new Set();
  function visit(dir, prefix) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const path = join(dir, entry.name);
      const url = prefix + '/' + encodeURIComponent(entry.name);
      if (entry.isDirectory()) visit(path, url);
      else if (entry.isFile() && entry.name.endsWith('.html') && entry.name !== '404.html') {
        if (!readFileSync(path, 'utf8').trim()) errors.push('Empty page ' + url);
        else pages.add(canonical(url));
      }
    }
  }
  visit(dist, '');
  return pages;
}

function sourceRoutes(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw Error('Expected a source object');
  const paths = new Set();
  const add = (value) => paths.add(canonical(pageUrl(value).pathname));
  const routeKeys = (obj) => Object.keys(obj).filter((key) => /^(?:\/|https?:\/\/)/i.test(key));
  for (const key of routeKeys(data)) add(key);
  let known = paths.size > 0;
  for (const field of ['sitemap_urls', '_original_urls', 'routes', 'urls', 'pages']) {
    if (!Object.hasOwn(data, field)) continue;
    known = true;
    const list = data[field];
    if (Array.isArray(list)) {
      for (const item of list) add(typeof item === 'string' ? item : (item?.url ?? item?.path));
    } else if (field === 'pages' && list && typeof list === 'object') {
      for (const key of Object.keys(list)) add(key);
    } else throw Error('Invalid route list in ' + field);
  }
  if (!known) throw Error('Missing source inventory');
  return paths;
}

function readInput(dir, name, parse) {
  try {
    return parse(JSON.parse(readFileSync(join(dir, name), 'utf8')));
  } catch (error) {
    throw Error(name + ' ' + error.message);
  }
}

function validDate(value) {
  if (
    !/^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d))?$/.test(
      value,
    )
  )
    return false;
  const day = value.slice(0, 10);
  return Number.isFinite(Date.parse(value)) && new Date(day).toISOString().startsWith(day);
}

function checkSitemap(file, pages) {
  const parser = new SaxesParser({ xmlns: true });
  let depth = 0,
    namespace,
    origin,
    field,
    value,
    location,
    modified;
  const declared = new Set();
  parser.on('doctype', () => {
    throw Error('Unexpected doctype');
  });
  parser.on('opentag', ({ local, uri }) => {
    depth++;
    if (depth === 1) {
      if (local !== 'urlset' || (uri && uri !== 'http://www.sitemaps.org/schemas/sitemap/0.9'))
        throw Error('Expected a sitemap urlset');
      namespace = uri;
    } else if (depth === 2) {
      if (local !== 'url' || uri !== namespace) throw Error('Expected url');
      location = modified = undefined;
    } else if (depth === 3 && uri === namespace && ['loc', 'lastmod'].includes(local)) {
      field = local;
      value = '';
    } else if (field) throw Error('Nested markup in ' + field);
  });
  const append = (text) => {
    if (field) value += text;
  };
  parser.on('text', append);
  parser.on('cdata', append);
  parser.on('closetag', () => {
    if (field === 'loc') {
      if (location) throw Error('Duplicate loc');
      const url = pageUrl(value.trim(), true);
      origin ??= url.origin;
      if (url.origin !== origin) throw Error('Mixed origins');
      location = canonical(url.pathname);
    } else if (field === 'lastmod') {
      if (modified || !validDate(value.trim())) throw Error('Invalid or duplicate lastmod');
      modified = true;
    }
    field = undefined;
    if (depth === 2) {
      if (!location) throw Error('Missing loc');
      if (!pages.has(location)) throw Error('No built HTML for ' + location);
      if (declared.has(location)) throw Error('Duplicate canonical route ' + location);
      declared.add(location);
    }
    depth--;
  });
  parser.write(readFileSync(file, 'utf8')).close();
  if (!declared.size) throw Error('Sitemap has no pages');
}

function checkInventory(dir, sources) {
  const classified = readInput(dir, inventory, (rows) => {
    if (!Array.isArray(rows)) throw Error('Expected classified rows');
    return new Set(rows.map((row) => canonical(pageUrl(row.url).pathname)));
  });
  for (const path of sources) {
    if (!classified.has(path)) throw Error(inventory + ' lacks a classification for ' + path);
  }
  const gate = join(import.meta.dirname, 'validate-page-set-completeness.mjs');
  const result = spawnSync(process.execPath, [gate, '--dir', dir], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status === 1) return false;
  if (result.status !== 0) throw Error('Inventory validation could not finish');
  return true;
}

function main() {
  if (process.argv.length > 3 || process.argv[2]?.startsWith('-'))
    throw Error('Usage: node validate-page-count.mjs [build-dir or build-dir/dist]');
  const input = resolve(process.argv[2] ?? '.');
  const dir = basename(input) === 'dist' ? dirname(input) : input;
  const dist = join(dir, 'dist');
  if (!lstatSync(dist, { throwIfNoEntry: false })?.isDirectory())
    throw Error('Missing static dist directory');
  const has = (name) => existsSync(join(dir, name));
  const errors = [];
  const pages = builtRoutes(dist, errors);
  const sources = has(scraped) ? readInput(dir, scraped, sourceRoutes) : undefined;
  if (!pages.has('/')) errors.push('Missing home page');
  if (pages.size > 1000) console.warn(label, 'Review large static inventory:', pages.size);
  const file = join(dist, 'sitemap.xml');
  if (existsSync(file)) {
    try {
      checkSitemap(file, pages);
    } catch (error) {
      errors.push('sitemap.xml ' + error.message);
    }
  }
  if (has(inventory)) {
    if (!errors.length && !checkInventory(dir, sources ?? []))
      errors.push('Classified inventory has gaps');
  } else {
    if (['_org_type.json', '_locales.json', '_page_set_gap.json', '_jewels.json'].some(has))
      throw Error('Supply ' + inventory + ' for a classified build');
    if (!sources) console.warn(label, 'No source inventory. Checking legacy landing pages only.');
    for (const path of sources ?? [])
      if (!pages.has(path)) errors.push('Missing source route ' + path);
    for (const group of [
      ['about', 'about-us'],
      ['services', 'programs', 'menu', 'portfolio', 'work', 'products'],
      ['contact', 'contact-us', 'donate', 'book', 'reach', 'appointment'],
    ]) {
      if (!group.some((name) => pages.has('/' + name)))
        errors.push('Missing landing page for ' + group.join(' or '));
    }
  }
  if (errors.length) {
    console.error(label, 'BUILD GATE FAILED', errors.length, 'issue(s)');
    for (const error of errors.slice(0, 20)) console.error('  ' + error);
    process.exitCode = 1;
    return;
  }
  console.log(label, pages.size + ' pages (source=' + (sources?.size ?? 'unknown') + ').');
}

try {
  main();
} catch (error) {
  console.error(label, error.message);
  process.exitCode = 2;
}

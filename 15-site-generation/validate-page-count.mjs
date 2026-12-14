#!/usr/bin/env node
/**
 * node validate-page-count.mjs [build-dir or build-dir/dist]
 * Offline check of static HTML coverage. Classified builds also run the
 * organization and language gate. Exit 0 passes, 1 reports gaps, 2 rejects input.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { localSitemap } from './_sitemap.mjs';

const label = '[validate-page-count]';
const inventory = '_url_inventory.json';
const scraped = '_scraped_content.json';

function canonical(path) {
  return path.replace(/\/+$/, '').replace(/\/index\.html$|\.html$/, '') || '/';
}

function pageUrl(value) {
  if (
    typeof value !== 'string' ||
    !/^(?:https?:\/\/|\/(?!\/))/i.test(value) ||
    /[\\\r\n]/.test(value)
  )
    throw Error('Expected an HTTP(S) URL or an absolute path');
  const url = new URL(value, 'https://source.example');
  if (url.username || url.password) throw Error('Unexpected URL credentials');
  return url;
}

function builtRoutes(dist, errors) {
  const pages = new Set();
  function visit(dir, prefix) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const path = join(dir, entry.name);
      const url =
        prefix + '/' + encodeURI(entry.name).replaceAll('#', '%23').replaceAll('?', '%3F');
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

async function main() {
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
  try {
    const declared = await localSitemap(dist, canonical);
    for (const path of declared)
      if (!pages.has(path)) errors.push('sitemap.xml No built HTML for ' + path);
  } catch (error) {
    errors.push('sitemap.xml ' + error.message);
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
  await main();
} catch (error) {
  console.error(label, error.message);
  process.exitCode = 2;
}

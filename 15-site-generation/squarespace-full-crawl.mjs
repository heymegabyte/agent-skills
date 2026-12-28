#!/usr/bin/env node
// Run from a private migration directory with the repository dependencies installed.
// DOMAIN=https://example.com node /path/to/squarespace-full-crawl.mjs
// This checks the public /blog collection against the sitemap. Reconcile omitted
// or unpublished content separately with the owner's source inventory.
import { randomUUID } from 'node:crypto';
import { closeSync, fsyncSync, lstatSync, openSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { REAL_HEADERS } from './_real-ua.mjs';
import { readSitemap } from './_sitemap.mjs';

function requireValid(value, message) {
  if (!value) throw new Error(message);
}

const domain = process.env.DOMAIN;
requireValid(URL.canParse(domain), 'Set DOMAIN to an HTTPS origin');
const site = new URL(domain);
requireValid(site.protocol === 'https:' && !site.username && !site.password &&
  site.href === site.origin + '/', 'Expected a public HTTPS origin without credentials or paths');
const delay = process.env.SLEEP_MS ?? '500';
requireValid(/^\d+$/.test(delay) && Number(delay) <= 60000, 'Invalid SLEEP_MS');

const deadline = AbortSignal.timeout(15 * 60_000);
let requests = 0;
let budget = 128 * 1024 * 1024;

async function* download(path, limit) {
  requireValid(++requests <= 200, 'Request limit exceeded');
  if (requests > 1) await sleep(Number(delay), undefined, { signal: deadline });
  const url = new URL(path, site);
  requireValid(url.origin === site.origin, 'Unexpected request origin');
  const response = await fetch(url, {
    headers: REAL_HEADERS,
    redirect: 'error',
    signal: AbortSignal.any([deadline, AbortSignal.timeout(30_000)]),
  });
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel();
    throw new Error('Archive request failed with HTTP ' + response.status);
  }
  for await (const chunk of response.body) {
    budget -= chunk.byteLength;
    limit -= chunk.byteLength;
    requireValid(limit >= 0 && budget >= 0, 'Archive byte limit exceeded');
    yield chunk;
  }
}

async function page(offset) {
  const chunks = [];
  for await (const bytes of download('/blog?format=json&offset=' + offset, 8 * 1024 * 1024)) chunks.push(bytes);
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('Invalid collection JSON');
  }
  requireValid(Array.isArray(data?.items), 'Missing collection items');
  if (data.pagination !== undefined && data.pagination !== null) {
    requireValid(typeof data.pagination.nextPage === 'boolean', 'Invalid pagination');
  }
  return data;
}

function canonical(path) {
  return path.replace(/\/$/, '') || '/';
}

function blogRoute(item) {
  requireValid(typeof item?.id === 'string' && item.id.trim() &&
    typeof item.body === 'string' && Number.isSafeInteger(item.publishOn) &&
    typeof item.fullUrl === 'string' && /^(?:\/(?!\/)|https:\/\/)/i.test(item.fullUrl) &&
    !/[\s\\?#]/.test(item.fullUrl), 'Incomplete post');
  const url = new URL(item.fullUrl, site);
  const route = canonical(url.pathname);
  requireValid(!url.username && !url.password && url.origin === site.origin &&
    route.startsWith('/blog/'), 'Unexpected blog route');
  return route;
}

async function collect() {
  const posts = new Map();
  const routes = new Set();
  const seen = new Set();
  let offset = 0;
  for (;;) {
    requireValid(seen.size < 100 && !seen.has(offset), 'Pagination limit or repeated offset');
    seen.add(offset);
    const { items, pagination } = await page(offset);
    if (items.length === 0) {
      requireValid(!pagination?.nextPage, 'Empty page claims another page');
      break;
    }
    for (const item of items) {
      const route = blogRoute(item);
      const prior = posts.get(item.id);
      if (prior) {
        requireValid(blogRoute(prior) === route && prior.publishOn === item.publishOn &&
          prior.body === item.body, 'Conflicting post identity');
        continue;
      }
      requireValid(!routes.has(route), 'Multiple IDs for a single route');
      routes.add(route);
      posts.set(item.id, item);
    }
    if (pagination?.nextPage === false) break;
    const next = pagination?.nextPageOffset ?? items.at(-1).publishOn;
    requireValid(['number', 'string'].includes(typeof next) && /^\d+$/.test(String(next)) &&
      Number.isSafeInteger(Number(next)), 'Invalid next offset');
    offset = Number(next);
  }

  requireValid(posts.size > 0, 'Empty collection requires manual verification');
  const sitemap = await readSitemap(path => download(path, 50 * 1024 * 1024), canonical, site.origin);
  const paths = [...sitemap].filter(path => path.startsWith('/blog/'));
  requireValid(paths.length === routes.size && paths.every(path => routes.has(path)),
    'Sitemap and exported routes differ. Reconcile archive pages before retrying.');
  return [...posts.values()].sort((a, b) => b.publishOn - a.publishOn);
}

function publish(posts) {
  const output = 'posts.json';
  const existing = lstatSync(output, { throwIfNoEntry: false });
  requireValid(!existing || existing.isFile(), 'Expected a regular output file');
  const temporary = '.posts-' + randomUUID();
  const fd = openSync(temporary, 'wx', 0o600);
  try {
    try {
      writeFileSync(fd, JSON.stringify(posts, null, 2));
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(temporary, output);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
}

const posts = await collect();
publish(posts);
console.log('Verified ' + posts.length + ' public blog routes against the sitemap and wrote posts.json');

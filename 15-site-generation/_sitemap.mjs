// Read a URL set or a single level of root-relative XML files. Never follow page URLs.
import { createReadStream, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { SaxesParser } from 'saxes';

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

const maxBytes = 52428800;
const maxEntries = 50000;

export async function localSitemap(dir, canonical, { mergeRootAliases = false } = {}) {
  if (!lstatSync(join(dir, 'sitemap.xml'), { throwIfNoEntry: false })) return new Set();
  return readSitemap(
    (path) => {
      const file = join(dir, path.slice(1));
      if (!lstatSync(file).isFile()) throw Error('Expected regular sitemap file ' + path);
      return createReadStream(file);
    },
    canonical,
    undefined,
    mergeRootAliases,
  );
}

export async function readSitemap(load, canonical, origin, mergeRootAliases = false) {
  const pages = new Set();
  const children = new Set();
  function record(raw, index) {
    if (!/^https?:\/\//i.test(raw) || raw.length >= 2048 || /[\s\\#]/.test(raw))
      throw Error('Invalid sitemap location');
    const url = new URL(raw);
    origin ??= url.origin;
    if (url.origin !== origin || url.username || url.password)
      throw Error('Unexpected sitemap origin ' + url.origin);
    if (index) {
      if (
        !/^\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.xml$/.test(url.pathname) ||
        url.search ||
        url.pathname === '/sitemap.xml'
      )
        throw Error('Expected a root-level child XML file');
      if (children.has(url.pathname)) throw Error('Duplicate sitemap child ' + url.pathname);
      children.add(url.pathname);
    } else {
      const path = canonical(url.pathname);
      if (pages.has(path) && !(mergeRootAliases && !children.size))
        throw Error('Duplicate canonical route ' + path);
      pages.add(path);
    }
  }

  async function parse(path, root) {
    const parser = new SaxesParser({ xmlns: true });
    let namespace, index, field, location, modified;
    let depth = 0,
      count = 0,
      value = '';
    parser.on('doctype', () => {
      throw Error('Unexpected sitemap doctype');
    });
    parser.on('opentag', ({ local, uri }) => {
      depth++;
      if (depth === 1) {
        index = root && local === 'sitemapindex';
        if (
          (!index && local !== 'urlset') ||
          (uri && uri !== 'http://www.sitemaps.org/schemas/sitemap/0.9')
        )
          throw Error('Expected a sitemap URL set or top-level index');
        namespace = uri;
      } else if (depth === 2) {
        if (uri !== namespace || local !== (index ? 'sitemap' : 'url'))
          throw Error('Unexpected sitemap entry');
        if (++count > maxEntries) throw Error('Too many sitemap entries');
        location = undefined;
        modified = false;
      } else if (depth === 3 && uri === namespace && ['loc', 'lastmod'].includes(local)) {
        field = local;
        value = '';
      } else if (field) throw Error('Nested markup in ' + field);
    });
    function append(text) {
      if (!field) return;
      value += text;
      if (value.length > 4096) throw Error('Oversized sitemap field');
    }
    parser.on('text', append);
    parser.on('cdata', append);
    parser.on('closetag', () => {
      if (field === 'loc') {
        if (location !== undefined) throw Error('Duplicate loc');
        location = value.trim();
      } else if (field === 'lastmod') {
        if (modified || !validDate(value.trim())) throw Error('Invalid or duplicate lastmod');
        modified = true;
      }
      field = undefined;
      if (depth === 2) {
        if (!location) throw Error('Missing sitemap loc');
        record(location, index);
      }
      depth--;
    });
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0;
    for await (const chunk of await load(path)) {
      size += chunk.byteLength;
      if (size > maxBytes) throw Error('Oversized sitemap file');
      parser.write(decoder.decode(chunk, { stream: true }));
    }
    parser.write(decoder.decode()).close();
    if (!count) throw Error('Empty sitemap ' + path);
  }
  await parse('/sitemap.xml', true);
  for (const path of children) await parse(path, false);
  return pages;
}

// Static build checks only. Browser parsing and hydrated state need separate tests.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function buildFiles(dir) {
  const files = [];
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git'].includes(item.name)) continue;
    const path = join(dir, item.name);
    if (item.isDirectory()) files.push(...buildFiles(path));
    if (item.isFile()) files.push(path);
  }
  return files;
}

export function decode(value) {
  const named = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
  return value.replace(/&(amp|quot|apos|lt|gt|nbsp|#\d+|#x[\da-f]+);/gi, (_, entity) => {
    if (entity[0] !== '#') return named[entity.toLowerCase()];
    const code = Number(entity.slice(1).replace(/^x/i, '0x'));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '\uFFFD';
  });
}

export function inspectDocument(html) {
  const head = new Map();
  const blocks = [];
  const links = [];
  const textNodes = [];
  const frames = [];
  const elements = [];
  const images = [];
  let picture;
  let previous = html.startsWith('\uFEFF') ? 1 : 0;
  let explicitHead = false;
  function collect(end) {
    if (templates || end <= previous) return;
    const part = decode(
      html
        .slice(previous, end)
        .replace(/&(?:Tab|NewLine);/g, ' ')
        .replace(/&nbsp;/gi, '\u00a0'),
    );
    // Only ASCII whitespace keeps the head open. A nonbreaking space starts body text.
    if (inHead && /[^\t\n\f\r ]/.test(part)) inHead = explicitHead = false;
    if (!explicitHead && part.trim()) textNodes.push(part.trim());
  }
  let base;
  let inHead = true;
  let templates = 0;
  const duplicates = [];
  function add(key, value) {
    if (head.has(key)) {
      if (['link:canonical', 'title', 'meta:description'].includes(key)) duplicates.push(key);
      return;
    }
    head.set(key, value.trim());
  }
  const tag =
    /<!--|<!doctype\b[^>]*>|<(\/?)([a-z][\w:-]*)(?=[\s/>])((?:"[^"]*"|'[^']*'|[^<>"'])*)>/gi;
  for (let m; (m = tag.exec(html));) {
    collect(m.index);
    previous = tag.lastIndex;
    if (m[0] === '<!--') {
      const end = html.indexOf('-->', tag.lastIndex);
      if (end < 0) {
        previous = html.length;
        break;
      }
      previous = tag.lastIndex = end + 3;
      continue;
    }
    if (!m[2]) continue; // Document type declaration.
    const name = m[2].toLowerCase();
    if (!templates && name === 'head') explicitHead = inHead && !m[1];
    if (!templates && name === 'body') explicitHead = false;
    if (name === 'template') {
      templates = Math.max(0, templates + (m[1] ? -1 : 1));
      continue;
    }
    if (m[1]) {
      if (!templates && name === 'picture') picture = undefined;
      if (!templates && name === 'head') inHead = false;
      continue;
    }
    if (name === 'plaintext') {
      if (!templates) inHead = explicitHead = false;
      break; // The rest of the document is text, including apparent closing tags.
    }
    let text = '';
    if (
      [
        'script',
        'style',
        'title',
        'textarea',
        'noscript',
        'iframe',
        'xmp',
        'noembed',
        'noframes',
      ].includes(name)
    ) {
      const end = new RegExp('</' + name + '\\s*>', 'ig');
      end.lastIndex = tag.lastIndex;
      const closing = end.exec(html);
      if (!closing) {
        previous = html.length;
        break;
      }
      text = html.slice(tag.lastIndex, closing.index);
      previous = tag.lastIndex = end.lastIndex;
    }
    if (templates) continue;
    if (
      ![
        'html',
        'head',
        'base',
        'title',
        'link',
        'meta',
        'style',
        'script',
        'noscript',
        'noframes',
      ].includes(name)
    )
      inHead = false;
    const attrs = new Map();
    for (const a of m[3].matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      const key = a[1].toLowerCase();
      if (!attrs.has(key)) attrs.set(key, decode(a[2] ?? a[3] ?? a[4] ?? ''));
    }
    elements.push({ name, attrs, text, inHead });
    if (
      name === 'script' &&
      attrs.get('type')?.trim().toLowerCase() === 'application/ld+json' &&
      !attrs.has('src')
    )
      blocks.push(text);
    if (name === 'picture') picture = [];
    if (name === 'source' && picture && attrs.has('srcset')) picture.push(attrs.get('srcset'));
    if (name === 'img') {
      images.push({
        src: attrs.get('src'),
        alt: attrs.get('alt') ?? null,
        sets: [...(picture ?? []), attrs.get('srcset')].filter(Boolean),
      });
      picture = undefined;
    }
    if (name === 'iframe' && attrs.has('src')) frames.push(attrs.get('src'));
    if (name === 'a' && attrs.has('href')) {
      const end = html.indexOf('<', tag.lastIndex);
      links.push({
        href: attrs.get('href').trim(),
        anchor: decode(html.slice(tag.lastIndex, end < 0 ? undefined : end)).trim(),
      });
    }
    if (!inHead) continue;
    if (name === 'base' && attrs.has('href')) base ??= attrs.get('href');
    if (name === 'title') add('title', decode(text));
    if (name === 'link') {
      for (const rel of (attrs.get('rel') ?? '').toLowerCase().split(/\s+/))
        add('link:' + rel, attrs.get('href') ?? '');
    }
    if (name === 'meta') {
      for (const kind of ['name', 'property']) {
        const key = attrs.get(kind)?.toLowerCase();
        if (key && key.startsWith('og:') === (kind === 'property'))
          add('meta:' + key, attrs.get('content') ?? '');
      }
    }
  }
  collect(html.length);
  return { head, duplicates, blocks, links, base, textNodes, frames, images, elements };
}

// The only exempt document is the explicitly unindexed root fallback.
export function isOfflineFallback(dist, file) {
  if (file !== join(dist, 'offline.html')) return false;
  const html = readFileSync(file, 'utf8');
  const robots = inspectDocument(html).head.get('meta:robots') ?? '';
  return robots
    .toLowerCase()
    .split(/[\s,]+/)
    .includes('noindex');
}

// Check the local typed-entity policy, without fetching or expanding remote contexts.
export function checkStructuredData(blocks, rel, failures, warnings = []) {
  const types = new Set();
  if (!blocks.length) failures.push(rel + ': 0 JSON-LD blocks (need ≥1 per public page)');
  for (const [i, raw] of blocks.entries()) {
    const label = rel + ': JSON-LD block ' + (i + 1);
    let value;
    try {
      value = JSON.parse(raw);
    } catch (err) {
      failures.push(label + ' unparsable: ' + err.message);
      continue;
    }
    const nodes = Array.isArray(value) ? [...value] : [value];
    const found = new Set();
    if (!nodes.some((node) => node?.['@context'])) warnings.push(label + ' missing @context');
    while (nodes.length) {
      const node = nodes.pop();
      if (!node || typeof node !== 'object' || Array.isArray(node)) {
        failures.push(label + ' expected a node object');
        break;
      }
      if ('@graph' in node) {
        if (Array.isArray(node['@graph'])) {
          for (const item of node['@graph']) nodes.push(item);
        } else nodes.push(node['@graph']);
      }
      if (!('@type' in node)) continue;
      const values = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
      if (!values.length || values.some((v) => typeof v !== 'string' || !v.trim())) {
        failures.push(label + ' invalid @type');
        break;
      }
      for (const type of values) found.add(type.trim());
    }
    if (!found.size) failures.push(label + ' missing a typed entity');
    for (const type of found) types.add(type);
  }
  return types;
}

// URLs run up to whitespace and can contain commas, including in data URLs.
export function imageSources(set) {
  const result = [];
  let pos = 0;
  while (pos < set.length) {
    while (pos < set.length && /[\s,]/.test(set[pos])) pos++;
    const start = pos;
    while (pos < set.length && !/\s/.test(set[pos])) pos++;
    const token = set.slice(start, pos);
    if (!token) break;
    result.push(token.replace(/,+$/, ''));
    if (!token.endsWith(',')) {
      const comma = set.indexOf(',', pos);
      if (comma < 0) break;
      pos = comma + 1;
    }
  }
  return result;
}

// Read one feed window. The caller decides whether it covers the intended corpus.
import { parseFragment } from 'parse5';
import { SaxesParser } from 'saxes';
import { REAL_UA_DESKTOP } from './_real-ua.mjs';

const MAX_BYTES = 8 * 1024 * 1024;
const BLOCKS = new Set(
  'address article aside blockquote br div figcaption h1 h2 h3 h4 h5 h6 hr li p pre section td th tr'.split(
    ' ',
  ),
);
const OMIT = new Set(['script', 'style', 'template', 'noscript', 'iframe', 'object']);
const clean = (value) => (typeof value === 'string' ? value.trim() : '');

function absolute(value, base) {
  if (!clean(value)) throw new Error('Missing URL');
  const url = new URL(value, base);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Expected an HTTP(S) URL without credentials');
  }
  return url.href;
}

function publication(value) {
  if (Number.isSafeInteger(value)) return new Date(value).toISOString();
  const text = clean(value);
  const iso =
    /^(\d{4}-\d{2}-\d{2})(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/i.exec(
      text,
    );
  const rss =
    /^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s*)?(\d{1,2})\s+([A-Za-z]{3})\s+\d{2}(?:\d{2})?\s+(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?\s+(?:[A-Z]{1,4}|[+-](?:[01]\d|2[0-3])[0-5]\d)$/i.exec(
      text,
    );
  if (!iso && !rss) throw new Error('Missing or invalid publication date');
  const day = new Date(iso ? iso[1] : text.replace(/\d{1,2}:.*$/, '00:00:00 GMT'));
  if (
    !Number.isFinite(day.getTime()) ||
    (iso ? day.toISOString().slice(0, 10) !== iso[1] : day.getUTCDate() !== Number(rss[1]))
  ) {
    throw new Error('Invalid calendar date');
  }
  return new Date(text).toISOString();
}

// Walk HTML fragments and inline Atom XHTML with the same block and visibility rules.
function article(root, base) {
  const parts = [];
  let imageUrl;
  const stack = [root];
  while (stack.length) {
    const node = stack.pop();
    if (typeof node === 'string') {
      parts.push(node);
      continue;
    }
    const name = node.tagName;
    if (OMIT.has(name)) continue;
    if (node.nodeName === '#text') parts.push(node.value);
    if (name === 'img' && !imageUrl) {
      const src = clean(node.attrs.find((attr) => attr.name === 'src')?.value);
      if (src && !/^(?:data|blob):/i.test(src)) imageUrl = absolute(src, node.base || base);
    }
    if (BLOCKS.has(name)) {
      parts.push('\n');
      stack.push('\n');
    }
    for (let i = (node.childNodes?.length ?? 0) - 1; i >= 0; i--) stack.push(node.childNodes[i]);
  }
  const text = parts
    .join('')
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
  return { text, imageUrl };
}

function xmlRoot(xml, base) {
  const parser = new SaxesParser({ xmlns: true });
  const stack = [{ base, childNodes: [] }];
  let count = 0;
  parser.on('doctype', () => {
    throw new Error('Feed must not declare a DTD');
  });
  parser.on('opentag', (tag) => {
    if (++count > 100000 || stack.length > 128) throw new Error('Feed exceeds XML limits');
    const parent = stack.at(-1);
    const attrs = Object.values(tag.attributes);
    const attributes = Object.fromEntries(attrs.map((attr) => [attr.name, attr.value]));
    const node = {
      tagName: tag.local,
      namespace: tag.uri,
      attributes,
      attrs,
      childNodes: [],
      base: attributes['xml:base'] ? absolute(attributes['xml:base'], parent.base) : parent.base,
    };
    parent.childNodes.push(node);
    stack.push(node);
  });
  parser.on('closetag', () => stack.pop());
  for (const event of ['text', 'cdata'])
    parser.on(event, (value) => {
      if (stack.length > 1) stack.at(-1).childNodes.push(value);
    });
  parser.write(xml).close();
  return stack[0].childNodes[0];
}

const children = (node, name) =>
  node?.childNodes.filter(
    (child) =>
      child.tagName === name &&
      (child.namespace === node.namespace || ['encoded', 'creator', 'date'].includes(name)),
  ) ?? [];
const first = (node, name) => children(node, name)[0];
const value = (node) =>
  node?.childNodes
    .filter((child) => typeof child === 'string')
    .join('')
    .trim() ?? '';

function xmlPosts(xml, base) {
  const root = xmlRoot(xml, base);
  const atom = root.tagName === 'feed';
  if (!atom && root.tagName !== 'rss') throw new Error('Expected RSS or Atom');
  const container = atom ? root : first(root, 'channel');
  return children(container, atom ? 'entry' : 'item').map((item) => {
    const field = (name) => value(first(item, name));
    const alt = children(item, 'link').find(
      (node) => !node.attributes.rel || node.attributes.rel === 'alternate',
    );
    const guid = first(item, 'guid');
    const permalink =
      guid?.attributes.isPermaLink !== 'false' && /^https?:\/\//i.test(value(guid))
        ? value(guid)
        : '';
    const link = absolute(
      atom ? alt?.attributes.href : value(alt) || permalink,
      alt?.base || item.base,
    );
    const title = first(item, 'title');
    const content = atom
      ? first(item, 'content') || first(item, 'summary')
      : first(item, 'encoded') || first(item, 'description');
    if (!content || content.attributes.src) throw new Error('Missing inline article content');
    const type = content.attributes.type;
    const markup =
      atom && (!type || type === 'text' || type === 'text/plain')
        ? { text: value(content) }
        : article(
            content.childNodes.some((n) => n.tagName) ? content : parseFragment(value(content)),
            content.base !== base ? content.base : link,
          );
    const enclosure =
      first(item, 'enclosure') ||
      children(item, 'link').find((n) => n.attributes.rel === 'enclosure');
    const photo = enclosure?.attributes.type?.startsWith('image/')
      ? enclosure.attributes.url || enclosure.attributes.href
      : undefined;
    const imageUrl = markup.imageUrl || (photo && absolute(photo, enclosure.base));
    const author = atom
      ? value(first(first(item, 'author') || first(root, 'author'), 'name'))
      : field('creator') || field('author');
    return {
      title:
        title?.attributes.type === 'html'
          ? article(parseFragment(value(title)), link).text
          : article(title || {}, link).text,
      link,
      author,
      pubDate: publication(
        field('published') || field('pubDate') || field('date') || field('updated'),
      ),
      text: markup.text,
      imageUrl,
    };
  });
}

function jsonPosts(raw, base) {
  const collection = JSON.parse(raw);
  if (!Array.isArray(collection?.items)) throw new Error('Missing Squarespace items');
  return collection.items.map((item) => {
    const link = absolute(item.fullUrl, base);
    const body = article(parseFragment(clean(item.body)), link);
    return {
      title: clean(item.title),
      link,
      author: clean(item.author?.displayName),
      pubDate: publication(item.publishOn ?? item.addedOn),
      text: body.text,
      imageUrl: item.assetUrl ? absolute(item.assetUrl, base) : body.imageUrl,
    };
  });
}

async function download(url, deadline) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': process.env.REAL_UA || REAL_UA_DESKTOP,
      Accept:
        'application/rss+xml, application/atom+xml, application/xml, application/json, */*;q=0.1',
    },
    signal: AbortSignal.any([deadline, AbortSignal.timeout(10000)]),
  });
  if (response.status !== 200) {
    await response.body?.cancel();
    if ([404, 410].includes(response.status)) return null;
    throw new Error('Blog source returned HTTP ' + response.status);
  }
  const chunks = [];
  let total = 0;
  if (response.body)
    for await (const chunk of response.body) {
      total += chunk.byteLength;
      if (total > MAX_BYTES) throw new Error('Feed exceeds 8 MiB');
      chunks.push(chunk);
    }
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)).trim();
  if (/^(?:<!doctype\s+html\b|<html\b)/i.test(raw)) return null;
  const posts = raw.startsWith('{') ? jsonPosts(raw, response.url) : xmlPosts(raw, response.url);
  if (!posts.length || posts.some((post) => !post.title || !post.text))
    throw new Error('Empty feed or incomplete blog post');
  return posts;
}

export async function readFeed(sourceUrl) {
  const source = new URL(absolute(String(sourceUrl)));
  source.hash = '';

  if (source.search) {
    const posts = await download(source.href, AbortSignal.timeout(10000));
    if (!posts) throw new Error('Requested feed unavailable');
    return posts;
  }
  const candidates = new Set([source.href]);
  if (source.pathname !== '/') candidates.add(source.href + '?format=rss');
  for (const path of [
    '/blog?format=rss',
    '/feed.xml',
    '/rss.xml',
    '/feed',
    '/atom.xml',
    '/blog?format=json-pretty',
  ]) {
    candidates.add(new URL(path, source).href);
  }
  const deadline = AbortSignal.timeout(30000);
  for (const url of candidates) {
    const posts = await download(url, deadline);
    if (posts) return posts;
  }
  throw new Error('No supported blog feed found');
}

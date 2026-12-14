// Static HTML only. Resolve visible text and local source markers without running page code.
import { parse } from 'parse5';

const ignored = new Set(['head', 'script', 'style', 'template', 'textarea', 'noscript', 'iframe', 'code', 'pre', 'svg', 'math']);
const blocks = new Set(['address', 'article', 'aside', 'blockquote', 'dd', 'div', 'dl', 'dt', 'figcaption', 'figure', 'footer', 'header', 'li', 'main', 'nav', 'ol', 'p', 'section', 'table', 'td', 'th', 'tr', 'ul', 'references']);
const labels = /^(?:references|bibliography|sources|citations)$/i;
const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;
const skip = node => ignored.has(node.tagName) || attr(node, 'hidden') !== undefined;
const plain = node => skip(node) ? '' : node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(plain).join('');
const clean = text => text.normalize('NFC').replace(/\s+/gu, ' ').trim();

function fragment(href) {
  if (!href?.startsWith('#')) return;
  try { return decodeURIComponent(href.slice(1)); } catch { return href.slice(1); }
}

export function readingBlocks(html) {
  const body = [], references = [], ids = new Map();
  let text = '', markers = [], links = [], active = [];
  function flush() {
    const value = clean(text);
    if (value || markers.length) {
      if (active.length) references.push({ text: value, ids: active.filter(Boolean), links });
      else body.push({ text: value, markers });
    }
    text = '';
    markers = [];
    links = [];
  }

  function visit(node, inList = false) {
    const tag = node.tagName;
    if (node.nodeName === '#text') {
      text += node.value;
      return;
    }
    const id = attr(node, 'id');
    if (id) ids.set(id, (ids.get(id) ?? 0) + 1);
    if (skip(node)) {
      if (tag === 'code' || tag === 'pre') text += ' ';
      return;
    }
    if (tag === 'br') {
      if (active.length) flush();
      else text += ' ';
      return;
    }
    const heading = /^h[1-6]$/.test(tag);
    const container = blocks.has(tag) || heading;
    const list = inList || tag === 'references' ||
      (container && [id, ...(attr(node, 'class') ?? '').split(/\s+/)].some(x => labels.test(x)));
    if (container) flush();
    if (list) active.push(id);

    const href = attr(node, 'href');
    if (tag === 'a' && href && list) links.push(href);
    if (!list && tag === 'a') {
      const target = fragment(href);
      const label = clean(plain(node));
      if (target && (/^ref[-_]?\d+$/i.test(target) || attr(node, 'data-citation') !== undefined ||
        node.parentNode?.tagName === 'sup' || inlineCites(label).length)) {
        markers.push({ id: target, label, index: clean(text).length });
      }
    }

    let level = 0;
    for (const child of node.childNodes ?? []) {
      if (/^h[1-6]$/.test(child.tagName) && !skip(child)) {
        const next = Number(child.tagName[1]);
        if (next <= level) level = 0;
        if (labels.test(clean(plain(child)).replace(/:$/, ''))) level = next;
      }
      visit(child, list || level > 0);
    }
    if (container) flush();
    if (list) active.pop();
  }
  visit(parse(html));
  flush();
  return { body, references, ids };
}

export const authorKey = (authors, year) => {
  const names = authors.length > 2 ? authors[0] + ' et al.' : authors.join(' & ');
  return clean(names).replace(/’/g, "'").replace(/\s+et al\.?$/i, ' et al.').toLowerCase() + '|' + year;
};

const author = /^[\p{L}][\p{L}\p{M}\d'’&.\s-]*$/u;
const parenthetic = /^(.+?),\s*(\d{4}[a-z]?)(?:,\s*pp?\.\s*\d+(?:[-–]\d+)?)?$/u;
const narrative = /(?:^|[^\p{L}])((?:\p{Lu}[\p{L}\p{M}'’.-]*\s+)(?:(?:\p{Lu}[\p{L}\p{M}'’.-]*|of|the|and|&|for|et|al\.)\s+){0,12})$/u;

export function inlineCites(text) {
  const cites = [];
  for (const match of text.matchAll(/\(([^()]+)\)/gu)) {
    for (const part of match[1].split(';')) {
      const parsed = parenthetic.exec(part.trim());
      if (!parsed || !author.test(parsed[1])) continue;
      cites.push({ label: part.trim(), key: authorKey(parsed[1].split(/\s*&\s*/), parsed[2]), index: match.index });
    }
    if (/^\d{4}[a-z]?$/.test(match[1])) {
      const names = narrative.exec(text.slice(Math.max(0, match.index - 160), match.index))?.[1]?.trim();
      if (names) cites.push({ label: names + ' ' + match[0], key: authorKey(names.split(/\s+(?:and|&)\s+/), match[1]), index: match.index });
    }
  }
  return cites;
}

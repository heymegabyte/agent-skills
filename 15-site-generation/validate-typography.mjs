#!/usr/bin/env node
// node validate-typography.mjs <build-dir> with _brand.json and dist/ or a flat export.
// Static family evidence only. Verify loading and actual role assignments in a browser.
import { lstatSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ident, lexer, parse, walk } from 'css-tree';
import { parse as parseHtml } from 'parse5';
import { buildFiles } from './_offline-document.mjs';

const families = new Set();
const normalize = (name) => name.trim().toLowerCase();

function stylesheet(href) {
  if (!URL.canParse(href, 'https://static.invalid/')) return;
  const url = new URL(href, 'https://static.invalid/');
  if (url.origin !== 'https://fonts.googleapis.com' || !['/css', '/css2'].includes(url.pathname))
    return;
  for (const query of url.searchParams.getAll('family')) {
    for (const spec of url.pathname === '/css' ? query.split('|') : [query]) {
      families.add(normalize(spec.split(':')[0]));
    }
  }
}

function declaration({ property, value }) {
  const name = ident.decode(property);
  const token = /^--font-(heading|body|logo)$/.test(name);
  const key = token ? 'font-family' : name.toLowerCase();
  if (!['font', 'font-family'].includes(key) || value.type !== 'Value') return;
  const match = lexer.matchProperty(key, value);
  if (!match.matched) return;
  let words = [];
  for (const item of value.children) {
    if (item.type === 'Operator' && item.value === ',') {
      if (words.length) families.add(normalize(words.join(' ')));
      words = [];
    } else if (key === 'font-family' || match.isProperty(item, 'font-family')) {
      if (item.type === 'String') words.push(item.value);
      if (item.type === 'Identifier') words.push(ident.decode(item.name));
    }
  }
  if (words.length) families.add(normalize(words.join(' ')));
}

function css(text, context = 'stylesheet') {
  const ast = parse(text, { context, parseCustomProperty: true });
  walk(ast, (node) => {
    if (node.type === 'Declaration') declaration(node);
    if (node.type === 'Atrule' && node.name.toLowerCase() === 'import') {
      const target = node.prelude?.children?.first;
      if (target?.type === 'Url' || target?.type === 'String') stylesheet(target.value);
    }
  });
}

function documentFonts(node) {
  const attrs = Object.fromEntries((node.attrs ?? []).map((attr) => [attr.name, attr.value]));
  if (node.tagName === 'link' && attrs.rel?.toLowerCase().split(/\s+/).includes('stylesheet')) {
    if (attrs.href) stylesheet(attrs.href);
  }
  if (attrs.style) css(attrs.style, 'declarationList');
  if (node.tagName === 'style' && (!attrs.type || attrs.type.toLowerCase() === 'text/css')) {
    css(node.childNodes.map((child) => child.value).join(''));
  }
  for (const child of node.childNodes ?? []) documentFonts(child);
}

function validate(root) {
  const file = join(root, '_brand.json');
  if (!lstatSync(file).isFile()) throw new Error('Expected a regular _brand.json');
  const { fonts } = JSON.parse(readFileSync(file, 'utf8'));
  const roles = ['heading', 'body', 'logo'].filter((role) => fonts?.[role] != null);
  if (!roles.length) throw new Error('Declare a heading, body or logo font in _brand.json');
  const dist = join(root, 'dist');
  const stat = lstatSync(dist, { throwIfNoEntry: false });
  if (stat && !stat.isDirectory()) throw new Error('Expected a dist directory');
  const files = buildFiles(stat ? dist : root).filter((path) => /\.(?:html?|css)$/i.test(path));
  if (!files.length) throw new Error('No HTML or CSS output found');
  for (const path of files) {
    const text = readFileSync(path, 'utf8');
    if (/\.css$/i.test(path)) css(text);
    else documentFonts(parseHtml(text));
  }
  let found = 0;
  for (const role of roles) {
    const name = fonts[role];
    if (typeof name !== 'string' || !name.trim()) throw new Error('Invalid font for ' + role);
    if (families.has(normalize(name))) {
      found++;
      continue;
    }
    const required = fonts.source === 'extracted' || fonts[role + '_source'] === 'extracted';
    console.error(required ? 'Missing' : 'Warning, missing', role, 'font', JSON.stringify(name));
    if (required) process.exitCode = 1;
  }
  console.log('Static font matches', found, 'of', roles.length);
}

try {
  validate(resolve(process.argv[2] || '.'));
} catch (error) {
  console.error('[validate-typography]', error.message);
  process.exitCode = 1;
}

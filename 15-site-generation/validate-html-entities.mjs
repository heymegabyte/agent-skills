#!/usr/bin/env node
// node validate-html-entities.mjs <project-root-or-export>
// Check HTML after one decode and authored string values before rendering.
// Hydrated text, translations and intentional examples still need browser review.
import { readFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { parse } from '@babel/parser';
import { parse as parseHtml, parseFragment } from 'parse5';
import { buildFiles } from './_offline-document.mjs';

const root = resolve(process.argv[2] || '.');
const labels = new Set(['alt', 'title', 'aria-label', 'aria-description', 'placeholder', 'value']);
const examples = new Set(['code', 'pre', 'script', 'style', 'template']);
const failures = new Set();

function inspect(file, value, line) {
  if (typeof value !== 'string') return;
  const candidates = /&(?:#[0-9]+|#[xX][\da-fA-F]+|[A-Za-z][a-zA-Z0-9]*);/g;
  for (const match of value.matchAll(candidates)) {
    const reference = match[0];
    // A legacy prefix alone (e.g. &not in &notable;) is not a named reference.
    const decoded = parseFragment('<i title="' + reference + '"></i>').childNodes[0].attrs[0].value;
    if (decoded === reference) continue;
    const number = line + value.slice(0, match.index).split('\n').length - 1;
    failures.add(relative(root, file) + ':' + number + ' literal ' + reference);
  }
}

function html(file, text) {
  const stack = [parseHtml(text, { sourceCodeLocationInfo: true })];
  while (stack.length) {
    const node = stack.pop();
    if (examples.has(node.tagName)) continue;
    const loc = node.sourceCodeLocation;
    if (node.nodeName === '#text') inspect(file, node.value, loc?.startLine ?? 1);
    for (const attr of node.attrs ?? []) {
      if (labels.has(attr.name)) inspect(file, attr.value, loc?.attrs?.[attr.name]?.startLine ?? 1);
    }
    for (const child of node.childNodes ?? []) stack.push(child);
  }
}

function source(file, text) {
  const plugins = [];
  if (/\.[cm]?tsx?$/i.test(file)) plugins.push('typescript');
  if (!/\.[cm]?ts$/i.test(file)) plugins.push('jsx');
  const tree = parse(text, { sourceType: 'unambiguous', plugins, attachComment: false });
  function visit(node, parent) {
    if (!node?.type) return;
    if (node.type === 'JSXElement' && examples.has(node.openingElement.name.name)) return;
    if (node.type === 'JSXAttribute' && !labels.has(node.name.name)) return;
    if (node.type === 'TaggedTemplateExpression' || node.type === 'TSLiteralType') return;
    if (node.type === 'StringLiteral' || node.type === 'JSXText') {
      if (parent?.source !== node && parent?.key !== node)
        inspect(file, node.value, node.loc.start.line);
      return;
    }
    if (node.type === 'TemplateElement') inspect(file, node.value.cooked, node.loc.start.line);
    for (const field of Object.values(node)) {
      if (Array.isArray(field)) {
        for (const child of field) visit(child, node);
      } else if (field?.type) visit(field, node);
    }
  }
  visit(tree.program);
}

function scan() {
  const files = buildFiles(root).filter((path) => {
    const parts = relative(root, path).split(sep);
    if (parts.some((part) => ['.cache', '.vite', '.turbo'].includes(part))) return false;
    if (/\.html?$/i.test(path)) return true;
    return parts[0] === 'src' && /\.[cm]?[jt]sx?$/i.test(path) && !/\.d\.[cm]?ts$/i.test(path);
  });
  if (!files.length) throw new Error('No HTML or authored source files found');
  for (const file of files) {
    try {
      const text = readFileSync(file, 'utf8');
      if (/\.html?$/i.test(file)) html(file, text);
      else source(file, text);
    } catch (error) {
      throw new Error(relative(root, file) + ': ' + error.message);
    }
  }
  console.log(files.length, 'files checked');
  if (failures.size) {
    for (const item of [...failures].sort().slice(0, 50)) console.error(item);
    throw new Error(
      failures.size +
        ' literal character references. Check rendered text and use intended characters.',
    );
  }
}

try {
  scan();
} catch (error) {
  console.error('[validate-html-entities]', error.message);
  process.exitCode = 1;
}

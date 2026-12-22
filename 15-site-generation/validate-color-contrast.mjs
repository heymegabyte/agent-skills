#!/usr/bin/env node
// Static CSS declaration checks. Exit 0 measured, 1 low contrast, 2 incomplete.
// Usage: node validate-color-contrast.mjs <build-dir>
import { readFileSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { buildFiles } from './_offline-document.mjs';

const build = resolve(process.argv[2] || '.');
const directory = (p) => statSync(p, { throwIfNoEntry: false })?.isDirectory();
const dist = directory(join(build, 'dist')) ? join(build, 'dist') : build;
const rules = [];
const roots = new Map();
const scoped = new Set();
for (const file of directory(dist) ? buildFiles(dist) : []) {
  if (!/\.css$/i.test(file)) continue;
  const css = readFileSync(file, 'utf8').replace(
    /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
    (token) => (token.startsWith('/') ? ' ' : '""'),
  );
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const declarations = new Map();
    function set(name, value, important) {
      if (important || !declarations.get(name)?.important)
        declarations.set(name, { value, important });
    }
    for (const declaration of body.split(';')) {
      const index = declaration.indexOf(':');
      if (index < 1) continue;
      const key = declaration.slice(0, index).trim();
      const property = key.startsWith('--') ? key : key.toLowerCase();
      const raw = declaration.slice(index + 1).trim();
      const important = /!\s*important\s*$/i.test(raw);
      const value = raw.replace(/!\s*important\s*$/i, '').trim();
      if (property === 'background') {
        set('background-color', value, important);
        set('background-image', 'none', important);
      } else if (property === 'font') {
        // A shorthand resets both longhands. Its full grammar needs a browser.
        set('font-size', null, important);
        set('font-weight', null, important);
      } else set(property, value, important);
    }
    for (const [key, { value }] of declarations) {
      if (!key.startsWith('--')) continue;
      if (selector.trim() !== ':root') {
        scoped.add(key);
        continue;
      }
      if (!roots.has(key)) roots.set(key, new Set());
      roots.get(key).add(value);
    }
    rules.push({ location: relative(dist, file) + ' ' + selector.trim().slice(-90), declarations });
  }
}

function resolveValue(value, local, seen = new Set()) {
  const match = value?.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.*))?\)$/s);
  if (!match) return value;
  const [, key, fallback] = match;
  if (seen.has(key) || seen.size >= 32) return;
  seen.add(key);
  if (local?.has(key)) return resolveValue(local.get(key).value, local, seen);
  if (local && scoped.has(key)) return;
  const options = roots.get(key);
  if (!options) return resolveValue(fallback?.trim(), local, seen);
  // Custom properties compute before inheritance. Root references cannot see
  // descendant overrides, and same-named local tokens are not root cycles.
  if (options.size === 1) return resolveValue([...options][0], undefined, local ? new Set() : seen);
}

function channel(raw, max) {
  if (!/^[+-]?(?:\d*\.)?\d+%?$/.test(raw)) return NaN;
  return Math.min(1, Math.max(0, parseFloat(raw) / (raw.endsWith('%') ? 100 : max)));
}
function color(input) {
  const value = input?.toLowerCase();
  if (value === 'black') return [0, 0, 0, 1];
  if (value === 'white') return [1, 1, 1, 1];
  if (value === 'transparent') return [0, 0, 0, 0];
  if (!value) return;
  if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(value)) {
    const hex = value.length <= 5 ? value.slice(1).replace(/./g, '$&$&') : value.slice(1);
    return hex
      .padEnd(8, 'f')
      .match(/../g)
      .map((pair) => parseInt(pair, 16) / 255);
  }
  const rgb = value.match(/^rgba?\(([^()]*)\)$/);
  if (!rgb) return;
  const parts = rgb[1].trim();
  let channels, alpha;
  if (parts.includes(',')) {
    channels = parts.split(',').map((v) => v.trim());
    if (channels.length === 4) alpha = channels.pop();
    if (new Set(channels.map((c) => c.endsWith('%'))).size !== 1) return;
  } else {
    const pieces = parts.split('/');
    if (pieces.length > 2) return;
    channels = pieces[0].trim().split(/\s+/);
    alpha = pieces[1]?.trim();
  }
  if (channels.length !== 3) return;
  const rgba = [...channels.map((c) => channel(c, 255)), channel(alpha ?? '1', 1)];
  if (rgba.every(Number.isFinite)) return rgba;
}

function luminance([r, g, b]) {
  const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}
function largeText(get) {
  const size = get('font-size');
  if (size === null) return;
  const match = size?.match(/^([\d.]+)(px|pt)$/i);
  if (!match) return false;
  const pt = Number(match[1]) * (match[2].toLowerCase() === 'px' ? 0.75 : 1);
  if (pt >= 18) return true;
  if (!(pt >= 14)) return false;
  const weight = get('font-weight');
  if (weight === null) return;
  return weight?.toLowerCase() === 'bold' || Number(weight) >= 700;
}

let measured = 0,
  failed = 0,
  unresolved = 0,
  belowEnhanced = 0;
for (const { location, declarations } of rules) {
  if (!declarations.has('color') || !declarations.has('background-color')) continue;
  const get = (key) => resolveValue(declarations.get(key)?.value, declarations);
  const fg = color(get('color')),
    bg = color(get('background-color'));
  if (
    !fg ||
    !bg ||
    bg[3] !== 1 ||
    (declarations.has('background-image') && get('background-image') !== 'none') ||
    (declarations.has('opacity') && channel(get('opacity'), 1) !== 1) ||
    declarations.has('filter') ||
    declarations.has('mix-blend-mode')
  ) {
    unresolved++;
    if (unresolved <= 20) console.warn(location + ': inspect rendered foreground and backdrop');
    continue;
  }
  const painted = bg.slice(0, 3).map((v, i) => fg[i] * fg[3] + v * (1 - fg[3]));
  const a = luminance(painted),
    b = luminance(bg);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const large = largeText(get);
  if (large === undefined && ratio >= 3 && ratio < 4.5) {
    unresolved++;
    if (unresolved <= 20) console.warn(location + ': inspect rendered font size and weight');
    continue;
  }
  const threshold = large || (large === undefined && ratio < 3) ? 3 : 4.5;
  measured++;
  if (ratio < threshold) {
    failed++;
    if (failed <= 30)
      console.error(location + ': ' + ratio.toFixed(4) + ':1 below ' + threshold + ':1');
  } else if (ratio < (large ? 4.5 : 7)) belowEnhanced++;
}
console.log(
  '[validate-color-contrast] measured ' +
    measured +
    ' declaration pairs, ' +
    failed +
    ' failures, ' +
    unresolved +
    ' unresolved, ' +
    belowEnhanced +
    ' AA only. Verify rendered states separately.',
);
if (!measured || unresolved) console.error('Static contrast evidence incomplete');
process.exitCode = failed ? 1 : !measured || unresolved ? 2 : 0;

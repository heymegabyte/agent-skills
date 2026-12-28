import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const tokens = read('10-experience-and-design-system/design-tokens.md');
const [css, usage] = [...tokens.matchAll(/```css\n([\s\S]*?)```/g)].map((match) => match[1]);
const sample = JSON.parse(tokens.match(/```json\n([\s\S]*?)```/)[1]);

function variables(block) {
  const result = new Map();
  for (const [, name, value] of block.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    assert(!result.has(name), 'Duplicate ' + name);
    result.set(name, value.trim());
  }
  return result;
}

const dark = variables(css.match(/:root\s*\{([^}]+)\}/)[1]);
const light = variables(css.match(/:root\[data-theme="light"\]\s*\{([^}]+)\}/)[1]);

function resolve(map, name, seen = new Set()) {
  assert(map.has(name), 'Missing ' + name);
  assert(!seen.has(name), 'Cycle at ' + name);
  const value = map.get(name);
  const alias = value.match(/^var\((--[\w-]+)\)$/);
  return alias ? resolve(map, alias[1], seen.add(name)) : value;
}

function luminance(value) {
  let rgb;
  if (/^#[\da-f]{6}$/i.test(value)) {
    rgb = value
      .slice(1)
      .match(/../g)
      .map((pair) => parseInt(pair, 16) / 255);
  } else {
    const match = value.match(/^hsl\((\d+), (\d+)%, (\d+)%\)$/);
    assert(match, 'Unsupported ' + value);
    const [, hue, saturation, lightness] = match.map(Number);
    assert(saturation <= 100 && lightness <= 100);
    const l = lightness / 100;
    const a = (saturation / 100) * Math.min(l, 1 - l);
    rgb = [0, 8, 4].map((offset) => {
      const k = (offset + hue / 30) % 12;
      return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    });
  }
  const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function checkColors(map) {
  function check(a, b, min) {
    const [low, high] = [a, b]
      .map((role) => luminance(resolve(map, '--color-' + role)))
      .sort((x, y) => x - y);
    assert((high + 0.05) / (low + 0.05) >= min, a + ' against ' + b);
  }
  for (const bg of ['bg', 'bg-secondary', 'bg-tertiary', 'bg-card', 'bg-elevated']) {
    for (const text of ['text', 'text-muted', 'text-secondary', 'success', 'warning', 'error'])
      check(text, bg, 4.5);
    for (const role of ['control-border', 'focus', 'action', 'action-hover']) check(role, bg, 3);
  }
  for (const fill of ['action', 'action-hover']) check('on-action', fill, 4.5);
}

test('semantic contrast on all sample surfaces', () => {
  checkColors(dark);
  checkColors(new Map([...dark, ...light]));
  assert.equal(luminance('hsl(0, 100%, 50%)'), luminance('#ff0000'));
  assert.throws(
    () => checkColors(new Map(dark).set('--color-error', '#060610')),
    /error against bg/,
  );
});

test('broken inputs cannot produce a pass', () => {
  assert.throws(() => variables('--a: red; --a: blue;'), /Duplicate/);
  assert.throws(() => resolve(variables('--a: var(--b);'), '--a'), /Missing/);
  assert.throws(() => resolve(variables('--a: var(--b); --b: var(--a);'), '--a'), /Cycle/);
  assert.throws(() => luminance('transparent'), /Unsupported/);
});

test('structured tokens and typed references agree with the CSS', () => {
  assert.equal(sample.action.$value, '{cyan}');
  const color = sample.cyan.$value;
  assert.equal(color.colorSpace, 'srgb');
  assert.equal(color.hex, resolve(dark, '--color-action').toLowerCase());
  assert.deepEqual(
    color.components,
    color.hex
      .slice(1)
      .match(/../g)
      .map((pair) => parseInt(pair, 16) / 255),
  );
  for (const [name, key] of [
    ['space', '--space-1'],
    ['motion', '--duration-slow'],
  ]) {
    const { value, unit } = sample[name].$value;
    assert.equal(value + unit, resolve(dark, key));
  }
  const typed = tokens.match(/```typescript\n([\s\S]*?)```/)[1];
  for (const [, name] of typed.matchAll(/var\((--[\w-]+)\)/g)) resolve(dark, name);
  assert.match(typed, /actionHover: 'var\(--color-action-hover\)'/);
});

test('hover excludes both disabled states and keyboard focus remains visible', () => {
  assert.match(usage, /\.primary-action:not\(:disabled\):not\(\[aria-disabled="true"\]\):hover/);
  assert.match(usage, /:focus-visible[^}]*outline-offset: 2px/);
});

test('library routing covers every policy role once and names actual packages', () => {
  const guide = read('reference/theme-tools-component-governance.md');
  const roles = Object.values(
    JSON.parse(read('reference/platform-stack.json')).defaultThemeToolsLibraries,
  ).flat();
  const table = [...guide.matchAll(/^\| `(@theme\.tools\/[\w-]+)` +\| `([^\x60]+)`/gm)];
  assert.deepEqual(
    table.map((row) => row[1]),
    roles,
  );
  for (const [, role, pkg] of table) {
    assert.equal(
      pkg,
      /^@theme\.tools\/(ui|themes|testing)$/.test(role) ? role.replace('.', '-') : role,
    );
  }
  assert.match(guide, /`@theme\.tools\/blog\/components-registry`/);
});

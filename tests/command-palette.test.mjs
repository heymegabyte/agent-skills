import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../06-build-and-slice-loop/keyboard-shortcuts-and-command-palette.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

const list = ['Home', 'Help', 'Settings'].map((label, index) => ({ id: String(index), label, run() {} }));

test('filter by label or ID and preserve action identity', () => {
  assert.deepEqual(api.matches(list, '  H '), list.slice(0, 2));
  assert.equal(api.matches(list, '2')[0].run, list[2].run);
  assert.deepEqual(api.matches(list, 'missing'), []);
  for (const bad of [[list[0], list[0]], [{ ...list[0], id: ' ' }], [{ ...list[1], run: null }]]) {
    assert.throws(() => api.matches(bad, ''));
  }
});

test('opening chords ignore repeated, modified and composing keys', () => {
  const e = { key: 'K', ctrlKey: true };
  assert.ok(api.chord(e));
  assert.ok(api.chord({ key: 'k', metaKey: true }));
  for (const patch of [{ ctrlKey: false }, { metaKey: true }, { repeat: true }, { shiftKey: true },
    { isComposing: true }, { altKey: true }, { defaultPrevented: true }, { key: '?' }]) {
    assert.ok(!api.chord({ ...e, ...patch }));
  }
});

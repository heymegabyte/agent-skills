import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../07-quality-and-verification/ui-completeness-sweep.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

test('only the selected enabled control is activated', async () => {
  const calls = [];
  const button = {
    waitFor() {}, isEnabled: () => true, click: () => calls.push('clicked'),
  };
  const page = { getByRole(role, options) {
    assert.equal(role, 'button');
    assert.deepEqual(options, { name: 'Show details', exact: true });
    return button;
  } };
  await api.exercise(page, 'Show details', true, async () => calls.push('verified'));
  assert.deepEqual(calls, ['clicked', 'verified']);
  await assert.rejects(api.exercise(page, 'Show details', false, assert.fail));
  button.isEnabled = () => false;
  await api.exercise(page, 'Show details', false, async () => calls.push('reason'));
  assert.deepEqual(calls, ['clicked', 'verified', 'reason']);
  await assert.rejects(api.exercise(page, 'Show details', 'false', assert.fail));
});

test('image classification distinguishes decorative, missing and broken images', () => {
  for (const [alt, decorative] of [['', true], ['City skyline', false]]) {
    assert.doesNotThrow(() => api.image({ alt, width: 12 }, decorative));
  }
  for (const [alt, width, decorative] of [[null, 12, true], ['', 12, false], [' ', 12, false],
    ['Logo', 12, true], ['Photo', 0, false], ['Photo', undefined, false]]) {
    assert.throws(() => api.image({ alt, width }, decorative));
  }
});

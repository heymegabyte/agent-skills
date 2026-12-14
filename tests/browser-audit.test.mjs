import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../07-quality-and-verification/chrome-and-browser-workflows.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

test('invalid and incomplete evidence cannot establish a clean automated result', () => {
  assert.doesNotThrow(() => api.requireClean({ errors: [], violations: [], incomplete: [] }));
  for (const key of ['errors', 'violations', 'incomplete']) {
    for (const bad of [null, undefined, ['finding']]) {
      assert.throws(() => api.requireClean({ errors: [], violations: [], incomplete: [], [key]: bad }));
    }
  }
});

test('unavailable document cannot pass and listeners are released', async () => {
  const registered = new Map();
  const page = {
    on(name, handler) { registered.set(name, handler); },
    off(name, handler) { assert.equal(registered.get(name), handler); registered.delete(name); },
    goto: async () => ({ status: () => 503 }),
  };
  await assert.rejects(api.audit(page, 'https://example.org/', 'Title', assert.fail), /document/);
  assert.equal(registered.size, 0);
});

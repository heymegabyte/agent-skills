import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('root lock resolves registry packages on the installing machine with pinned integrity', () => {
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  for (const [path, item] of Object.entries(lock.packages)) {
    if (!path || item.link) continue;
    assert.equal(item.resolved, undefined, path);
    assert.match(item.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/, path);
  }
});

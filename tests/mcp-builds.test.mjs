import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkLock, checkShared } from '../bin/check-mcp-builds.mjs';

const load = file => JSON.parse(readFileSync(new URL('../mcp-servers/resend-mcp/mcp-server/' + file, import.meta.url)));
const manifest = load('package.json');
const lock = load('package-lock.json');

test('lock root and integrity must match the manifest and package records', () => {
  checkLock(manifest, lock);
  for (const mutate of [
    value => { value.packages[''].dependencies.zod = '0.0.1'; },
    value => { delete value.packages['node_modules/zod']; },
    value => { value.packages['node_modules/zod'].integrity = 'sha512-placeholder'; },
    value => { value.name = 'different'; },
  ]) {
    const copy = structuredClone(lock);
    mutate(copy);
    assert.throws(() => checkLock(manifest, copy));
  }
});

test('only package names may differ across generated builds', () => {
  const other = { ...manifest, name: 'other' };
  checkShared(manifest, lock, other);
  assert.throws(() => checkShared(manifest, lock, { ...other, devDependencies: {} }));
  const changed = structuredClone(lock);
  changed.name = changed.packages[''].name = other.name;
  checkShared(manifest, lock, other, changed);
  changed.packages['node_modules/zod'].version = '3.0.0';
  assert.throws(() => checkShared(manifest, lock, other, changed));
});

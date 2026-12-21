import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { checkLock, checkShared, checkResendBuild } from '../bin/check-mcp-builds.mjs';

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

test('tracked Resend entry and helper must both match the compiled package', t => {
  const root = mkdtempSync(join(tmpdir(), 'resend-build-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = new URL('../mcp-servers/resend-mcp/mcp-server/dist/', import.meta.url);
  cpSync(source, join(root, 'compiled/dist'), { recursive: true });
  const tracked = join(root, 'tracked');
  for (const file of ['index.js', 'mcp-error-response.js']) {
    cpSync(source, join(tracked, 'dist'), { recursive: true });
    checkResendBuild(join(root, 'compiled'), tracked);
    const entry = join(tracked, 'dist', file);
    writeFileSync(entry, 'drift');
    assert.throws(() => checkResendBuild(join(root, 'compiled'), tracked), /build differs/);
    rmSync(entry);
    assert.throws(() => checkResendBuild(join(root, 'compiled'), tracked), { code: 'ENOENT' });
  }
});

test('registry records identify the expected package and version without echoing the URL', () => {
  const key = 'node_modules/@modelcontextprotocol/sdk';
  for (const mutate of [
    pkg => { pkg.resolved = lock.packages['node_modules/zod'].resolved; },
    pkg => { pkg.version = '0.0.0'; },
    pkg => { pkg.resolved = pkg.resolved.replace('https://', 'https://PRIVATE@'); },
    pkg => { pkg.resolved += '?PRIVATE'; },
    pkg => { pkg.resolved = 'PRIVATE'; },
    pkg => { pkg.integrity = 'sha512-' + 'B'.repeat(86) + '=='; },
    pkg => { pkg.link = true; },
  ]) {
    const copy = structuredClone(lock);
    mutate(copy.packages[key]);
    assert.throws(() => checkLock(manifest, copy), error => {
      assert.doesNotMatch(String(error), /PRIVATE/);
      return /registry record|integrity/.test(error.message);
    });
  }
});

test('optional root dependencies need lock entries even when installation omits them', () => {
  const copy = structuredClone(lock);
  const optionalDependencies = { 'missing-optional': '^1.0.0' };
  copy.packages[''].optionalDependencies = optionalDependencies;
  assert.throws(() => checkLock({ ...manifest, optionalDependencies }, copy), /missing missing-optional/);
});

test('extra distribution files on either side prevent a successful comparison', t => {
  const root = mkdtempSync(join(tmpdir(), 'resend-extra-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = new URL('../mcp-servers/resend-mcp/mcp-server/dist/', import.meta.url);
  const dirs = ['compiled', 'tracked'].map(name => join(root, name));
  for (const dir of dirs) cpSync(source, join(dir, 'dist'), { recursive: true });
  for (const dir of dirs) {
    const extra = join(dir, 'dist', 'extra.js');
    writeFileSync(extra, 'drift');
    assert.throws(() => checkResendBuild(...dirs), /Resend build outputs/);
    rmSync(extra);
  }
});

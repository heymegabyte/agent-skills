import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifyBundleLock } from '../bin/lib/package-inventory.mjs';

test('root lock resolves registry packages on the installing machine with pinned integrity', () => {
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  for (const [path, item] of Object.entries(lock.packages)) {
    if (!path || item.link) continue;
    assert.equal(item.resolved, undefined, path);
    assert.match(item.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/, path);
  }
});

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'lock fixture '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const manifest = {
    name: 'app',
    version: '1.0.0',
    dependencies: { '@team/editor': '1.0.0' },
    devDependencies: { test: '2.0.0' },
    bundleDependencies: ['@team/editor'],
    bin: { app: 'bin/app.js' },
    license: 'MIT',
  };
  const editor = 'node_modules/@team/editor';
  const helper = 'node_modules/helper';
  const packages = {
    '': structuredClone(manifest),
    [editor]: { version: '1.0.0', dependencies: { helper: '^2' }, inBundle: true },
    [helper]: { version: '2.1.0', inBundle: true },
    'node_modules/test': { version: '2.0.0', dev: true },
  };
  const lock = { name: 'app', version: '1.0.0', lockfileVersion: 3, packages };
  const files = new Set();
  function put(path, data) {
    mkdirSync(join(root, path), { recursive: true });
    files.add(path + '/package.json');
    writeFileSync(join(root, path, 'package.json'), JSON.stringify(data));
  }
  put(editor, { name: '@team/editor', ...packages[editor] });
  put(helper, { name: 'helper', ...packages[helper] });
  return {
    check: () => verifyBundleLock(manifest, lock, root, files),
    files,
    put,
    packages,
    lock,
    editor,
    helper,
  };
}

test('verify locked direct and transitive versions, names and dependency edges', (t) => {
  const { check, put, editor, helper, packages } = fixture(t);
  assert.equal(check(), 2);
  put(helper, { name: 'helper', version: '2.0.0' });
  assert.throws(check, /version/);
  put(helper, { name: 'other', version: '2.1.0' });
  assert.throws(check, /name/);
  put(helper, { name: 'helper', ...packages[helper] });
  put(editor, { name: '@team/editor', version: '1.0.0' });
  assert.throws(check, /dependencies/);
});

test('reject missing, undeclared and dev-only bundle members', (t) => {
  const { check, files, packages, helper } = fixture(t);
  files.delete(helper + '/package.json');
  assert.throws(check, /Missing/);
  files.add(helper + '/package.json');
  for (const path of [
    'node_modules/test/extra.js',
    'node_modules/unknown/package.json',
    'node_modules/@team/editor/node_modules/extra/file',
  ]) {
    files.add(path);
    assert.throws(check, /Unexpected/);
    files.delete(path);
  }
  packages[helper].inBundle = false;
  assert.throws(check, /bundle/);
  delete packages[helper];
  assert.throws(check, /Missing/);
});

test('fail on inconsistent root metadata and bundle flags', (t) => {
  const { check, lock, packages, editor } = fixture(t);
  for (const field of [
    'version',
    'bin',
    'license',
    'dependencies',
    'devDependencies',
    'bundleDependencies',
  ]) {
    const previous = packages[''][field];
    delete packages[''][field];
    assert.throws(check, /root/);
    packages[''][field] = previous;
  }
  packages[editor].version = '2.0.0';
  assert.throws(check, /direct/);
  packages[editor].version = '1.0.0';
  packages['node_modules/test'].inBundle = true;
  assert.throws(check, /bundle/);
  delete packages['node_modules/test'].inBundle;
  lock.lockfileVersion = 2;
  assert.throws(check, /lockfile/);
});

test('nested packages use the closest installed dependency', (t) => {
  const { check, packages, put, editor, helper, files } = fixture(t);
  const nested = editor + '/' + helper;
  packages[nested] = packages[helper];
  delete packages[helper];
  files.delete(helper + '/package.json');
  put(nested, { name: 'helper', version: '2.1.0' });
  assert.equal(check(), 2);
});

test('resolve hoisted and nested packages separately and terminate dependency cycles', (t) => {
  const { check, packages, put, editor, helper, files } = fixture(t);
  const nested = editor + '/' + helper;
  const sibling = 'node_modules/sibling';
  packages[editor].dependencies.sibling = '^1';
  packages[nested] = { version: '2.2.0', inBundle: true };
  packages[sibling] = {
    version: '1.0.1',
    dependencies: { helper: '^2', '@team/editor': '^1' },
    inBundle: true,
  };
  put(editor, { name: '@team/editor', ...packages[editor] });
  put(nested, { name: 'helper', ...packages[nested] });
  put(sibling, { name: 'sibling', ...packages[sibling] });
  files.add(helper + '/docs/other_node_modules/example.js');
  assert.equal(check(), 4);
  put(nested, { name: 'helper', ...packages[helper] });
  assert.throws(check, /version/);
});

test('reject optional metadata drift and unlisted dependency directory aliases', (t) => {
  const { check, packages, put, helper, files } = fixture(t);
  for (const [key, value] of [
    ['license', 'MIT'],
    ['engines', { node: '>=24' }],
  ]) {
    put(helper, { name: 'helper', ...packages[helper], [key]: value });
    assert.throws(check, new RegExp(key));
  }
  put(helper, { name: 'helper', ...packages[helper] });
  files.add('node_modules/@team/editor/node_modules/.bin/extra');
  assert.throws(check, /Unexpected/);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { compareSimulation, selectedFiles } from '../bin/check-jsr-dry-run.mjs';

const manifest = {
  name: '@scope/example',
  version: '1.0.0',
  publish: { include: ['agents/**'], exclude: ['agents/alias.md'] },
};
const root = join(tmpdir(), 'JSR fixture #1');
const row = (path) => '   ' + pathToFileURL(join(root, path)).href + ' (2.1KB)';
const file = 'agents/é a.md';
const check = (rows, id = '@scope/example@1.0.0', end = 'Success Dry run complete') =>
  compareSimulation(
    root,
    manifest,
    new Set([file]),
    ['Simulating publish of ' + id + ' with files:', ...rows, end].join('\r\n'),
  );

test('decode file URLs relative to the checkout', () => {
  assert.equal(check([row(file)]), 1);
});

test('reject incomplete, malformed or wrong-package output', () => {
  assert.throws(() => check([row(file)], 'other@1'));
  assert.throws(() => check([row(file)], undefined, ''));
  assert.throws(() => check([row(file), '   malformed']));
});

test('reject missing, unexpected and repeated entries', () => {
  assert.throws(() => check([]), /missing/);
  assert.throws(() => check([row(file), row('extra.md')]), /extra.md/);
  assert.throws(() => check([row(file), row(file)]), /Duplicate/);
});

test('require direct aliases to selected regular agent profiles', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'agent profiles '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'agents'));
  writeFileSync(join(dir, file), 'profile');
  const alias = 'agents/alias.md';
  symlinkSync('é a.md', join(dir, alias));
  assert.deepEqual(selectedFiles(dir, manifest, [alias, file]), new Set([file]));
  assert.throws(() => selectedFiles(dir, manifest, [alias]), /target/);
  assert.throws(() => selectedFiles(dir, manifest, [file]), /exclusion/);
  assert.throws(
    () => selectedFiles(dir, { publish: { include: ['agents/**'] } }, [alias, file]),
    /alias/,
  );
});

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'model scan '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  for (const file of ['bin/check-deprecated-models.sh', 'bin/lib/emit-json.sh']) {
    copyFileSync(new URL('../' + file, import.meta.url), join(root, file));
  }
  const run = (...args) =>
    spawnSync('/bin/bash', ['bin/check-deprecated-models.sh', '--json', ...args], {
      cwd: root,
      encoding: 'utf8',
      timeout: 15000,
      env: { PATH: join(root, 'bin') + ':/usr/bin:/bin', CDPATH: tmpdir() },
    });
  return { root, run };
}

test('empty scans and unknown options cannot signal success', (t) => {
  const { root, run } = fixture(t);
  assert.equal(run().status, 2);
  writeFileSync(join(root, 'README.md'), 'Current guide\n');
  assert.equal(run('--typo').status, 2);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).hits, []);
});

test('an exemption in a path does not hide a recommendation', (t) => {
  const { root, run } = fixture(t);
  mkdirSync(join(root, 'rules'));
  writeFileSync(join(root, 'rules/legacy guide.md'), 'GPT-4o retired\nUse GPT-4o\n');
  const result = run();
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(
    JSON.parse(result.stdout).hits.map((hit) => hit.location),
    ['rules/legacy guide.md:2'],
  );
});

for (const command of ['grep', 'awk'])
  test('failed ' + command + ' cannot pass as a clean scan', (t) => {
    const { root, run } = fixture(t);
    writeFileSync(join(root, 'README.md'), 'Current guide\n');
    writeFileSync(join(root, 'bin', command), '#!/bin/sh\nexit 2\n', { mode: 0o755 });
    const result = run();
    assert.equal(result.status, 2);
    assert.doesNotMatch(result.stdout, /"exit":0/);
  });

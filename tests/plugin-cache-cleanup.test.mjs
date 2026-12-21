import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const helper = join(import.meta.dirname, '../bin/cleanup-plugin-temp.sh');
function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'plugin cleanup '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const cache = join(home, '.claude/plugins/cache');
  function old(name) {
    const dir = join(cache, name);
    mkdirSync(dir, { recursive: true });
    const stamp = Date.now() / 1000 - 10 * 86400;
    utimesSync(dir, stamp, stamp);
    return dir;
  }
  function run(...args) {
    return spawnSync('/bin/bash', [helper, ...args], {
      cwd: home,
      encoding: 'utf8',
      timeout: 8000,
      env: { HOME: home, PATH: process.env.PATH },
    });
  }
  return { home, cache, old, run };
}

test('reject invalid cleanup options before deleting anything', (t) => {
  const { old, run } = fixture(t);
  const dir = old('temp_git_keep');
  for (const args of [['--dryrun'], ['--dry-run', 'bad'], ['--dry-run', '--dry-run']]) {
    assert.equal(run(...args).status, 2);
    assert.ok(existsSync(dir));
  }
});

test('preview and delete report different outcomes and respect depth and age', (t) => {
  const { cache, old, run } = fixture(t);
  const remove = [old('temp_git_space here'), old('market/temp_subdir_line\nbreak.clone')];
  const keep = [
    old('other'),
    old('market/deep/temp_git_ignore'),
    old('temp_subdir_no_suffix'),
    join(cache, 'temp_git_recent'),
  ];
  mkdirSync(keep.at(-1));
  symlinkSync(keep[0], join(cache, 'temp_git_link'));
  const preview = run('--dry-run');
  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stdout, /Candidates: 2.*Deleted: 0/);
  assert.doesNotMatch(preview.stdout, /Freed|line\nbreak/);
  assert.ok(remove.every((p) => existsSync(p)));
  const actual = run();
  assert.equal(actual.status, 0, actual.stderr);
  assert.match(actual.stdout, /Deleted: 2/);
  assert.ok(remove.every((p) => !existsSync(p)));
  assert.ok(keep.every((p) => existsSync(p)));
  assert.ok(existsSync(join(cache, 'temp_git_link')));
});

test('linked or malformed plugin roots fail closed while a missing cache is empty', (t) => {
  const { home, cache, old, run } = fixture(t);
  assert.equal(run().status, 0);
  mkdirSync(cache, { recursive: true });
  const target = old('../../../outside/temp_git_target');
  rmSync(cache, { recursive: true });
  symlinkSync(join(home, 'outside'), cache);
  assert.notEqual(run().status, 0);
  assert.ok(existsSync(target));
  rmSync(cache);
  writeFileSync(cache, 'not a directory');
  assert.notEqual(run().status, 0);
});

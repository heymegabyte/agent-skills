import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';

test('the recovered pre-archive workflow retains its original Git tree', () => {
  const root = join(import.meta.dirname, '..');
  const dir = 'openspec/recovery/b60a6763/operational-prompt-hydration-workflow';
  const tracked = execFileSync('git', ['ls-files', '-z', '--', dir], {cwd: root, encoding: 'utf8'});
  assert.equal(tracked.split('\0').filter(Boolean).length, 34);
  const tree = execFileSync('git', ['write-tree', '--prefix=' + dir + '/'], {cwd: root, encoding: 'utf8'});
  assert.equal(tree.trim(), 'cdf22cc3900bb7f5dddf490455fc04091fbde13b');
  execFileSync('git', ['diff', '--quiet', '--', dir], {cwd: root});
});

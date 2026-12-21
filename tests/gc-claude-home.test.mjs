import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, truncateSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = new URL('../bin/gc-claude-home.mjs', import.meta.url);
function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'history-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const path = (...parts) => join(home, '.claude', ...parts);
  const run = (...args) => spawnSync(process.execPath, args[0] === 'import'
    ? ['--input-type=module', '-e', 'await import(' + JSON.stringify(cli.href) + ')']
    : [fileURLToPath(cli), ...args], { encoding: 'utf8', env: { HOME: home, PATH: process.env.PATH } });
  function file(folder, name, time, size = 1) {
    mkdirSync(path(folder), { recursive: true });
    const target = path(folder, name);
    writeFileSync(target, 'x');
    truncateSync(target, size);
    utimesSync(target, time, time);
    return target;
  }
  return { run, file, path };
}

test('redirected backup roots block the entire cleanup before pruning history', t => {
  const { run, file, path } = fixture(t);
  const history = file('file-history', 'old', 1);
  const protectedFile = file('projects', 'protected', 1);
  for (let i = 0; i < 20; i++) file('projects', String(i), i + 2);
  symlinkSync(path('projects'), path('backups'));
  assert.notEqual(run('--apply').status, 0);
  assert.ok(existsSync(history) && existsSync(protectedFile));
});

test('imports, dry runs and conflicting flags cannot delete history', t => {
  const { run, file } = fixture(t);
  const old = file('file-history', 'old', 1);
  assert.equal(run('import').stdout, '');
  assert.equal(run().status, 0);
  assert.notEqual(run('--apply', '--dry-run').status, 0);
  assert.ok(existsSync(old));
});

test('retain whole sessions by newest snapshot and include incoming bytes in the cap', t => {
  const { run, file } = fixture(t);
  const now = Date.now() / 1000;
  const old = file('file-history/current', 'first', 0);
  file('file-history/current', 'last', now, 100 * 1048576 - 1);
  const excess = file('file-history', 'excess', now - 10);
  const expired = file('file-history', 'epoch', 0);
  const result = run('--apply');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(old));
  assert.ok(!existsSync(excess) && !existsSync(expired));
});

test('nested backup bytes are counted and symlinks never consume retention slots', t => {
  const { run, file, path } = fixture(t);
  const oldest = file('backups/old', 'nested', 1, 1048576);
  utimesSync(path('backups/old'), 1, 1);
  const kept = Array.from({ length: 20 }, (_, i) => file('backups', String(i), i + 2));
  symlinkSync(kept.at(-1), path('backups/link'));
  assert.match(run().stdout, /1\.0 MiB/);
  assert.ok(existsSync(oldest));
  assert.equal(run('--apply').status, 0);
  assert.ok(!existsSync(oldest) && kept.every(name => existsSync(name)));
  assert.ok(existsSync(path('backups/link')));
});

test('linked Claude roots and linked descendants leave the original data intact', t => {
  const { run, file, path } = fixture(t);
  const target = file('projects', 'keep', 1);
  const old = file('file-history/session', 'entry', 1);
  symlinkSync(target, path('file-history/session/link'));
  assert.equal(run('--apply').status, 0);
  assert.ok(existsSync(old) && existsSync(target));
  const linked = fixture(t);
  symlinkSync(path(), linked.path());
  assert.notEqual(linked.run('--apply').status, 0);
  assert.ok(existsSync(old) && existsSync(target));
});

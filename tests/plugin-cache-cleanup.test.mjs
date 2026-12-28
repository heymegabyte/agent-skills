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

const purge = join(import.meta.dirname, '../bin/purge-disabled-plugin-caches.sh');
function pluginFixture(t) {
  const { home, cache, old } = fixture(t);
  const cli = join(home, 'claude');
  const id = 'resend@market';
  const current = old('market/resend/2.0.0');
  const installed = { installPath: current, scope: 'user', version: '2.0.0' };
  const row = { ...installed, id, enabled: false };
  const registry = join(home, '.claude/plugins/installed_plugins.json');
  const list = join(home, 'list.json');
  writeFileSync(registry, JSON.stringify({ version: 2, plugins: { [id]: [installed] } }));
  writeFileSync(list, JSON.stringify([row]));
  writeFileSync(cli, '#!/bin/sh\n[ "$*" = "plugin list --json" ] || exit 4\ncat "$HOME/list.json"\n', { mode: 0o700 });
  function version(path, name = 'resend') {
    const dir = old(path + '/.claude-plugin');
    writeFileSync(join(dir, 'plugin.json'), JSON.stringify({ name, version: path.split('/').at(-1) }));
    return old(path);
  }
  const stale = version('market/resend/1.0.0');
  function run(...args) {
    return spawnSync('/bin/bash', [purge, ...args], {
      cwd: home, encoding: 'utf8', timeout: 8000,
      env: { HOME: home, PATH: home + ':' + process.env.PATH },
    });
  }
  return { home, cache, run, current, stale, row, registry, list, version, cli };
}

test('disabled plugin cleanup previews by default and refuses mistyped options', (t) => {
  const { run, current, stale } = pluginFixture(t);
  for (const args of [['--dryrun'], ['--apply', '--dry-run'], ['--apply', '--apply']]) {
    assert.equal(run(...args).status, 2);
  }
  for (const args of [[], ['--dry-run']]) {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Candidates: 1.*Deleted: 0/);
    assert.doesNotMatch(result.stdout, /Freed/);
  }
  assert.ok(existsSync(current) && existsSync(stale));
});

test('apply removes only a stale matching version and preserves other registrations', (t) => {
  const { run, row, registry, current, stale, version, cache } = pluginFixture(t);
  const protectedPath = version('market/resend/1.2.0');
  const recent = version('market/resend/3.0.0');
  utimesSync(recent, new Date(), new Date());
  const keep = [current, protectedPath, recent, version('market/resend-tools/1.0.0'),
    version('other/resend/1.0.0'), version('market/resend/0.9.0', 'different')];
  writeFileSync(registry, JSON.stringify({ version: 2, plugins: { [row.id]: [row, { ...row,
    scope: 'project', installPath: protectedPath, version: '1.2.0' }] } }));
  symlinkSync(protectedPath, join(cache, 'market/resend/0.5.0'));
  const result = run('--apply');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Candidates: 1.*Deleted: 1/);
  assert.ok(!existsSync(stale));
  assert.ok(keep.every((p) => existsSync(p)));
  assert.match(run('--apply').stdout, /Deleted: 0/);
});

test('enabled peers, malformed inventories and linked roots cannot authorize deletion', (t) => {
  const { run, row, list, stale, registry, cache, home } = pluginFixture(t);
  writeFileSync(list, JSON.stringify([row, { ...row, enabled: true }]));
  assert.equal(run('--apply').status, 0);
  assert.ok(existsSync(stale));
  for (const bad of ['broken', '{}', JSON.stringify([{ ...row, enabled: 0 }])]) {
    writeFileSync(list, bad);
    assert.notEqual(run('--apply').status, 0);
    assert.ok(existsSync(stale));
  }
  writeFileSync(list, JSON.stringify([row]));
  writeFileSync(registry, '{"version":1}');
  assert.notEqual(run('--apply').status, 0);
  assert.ok(existsSync(stale));
  rmSync(cache, { recursive: true });
  symlinkSync(home, cache);
  assert.notEqual(run('--apply').status, 0);
});

test('absent caches and missing plugin directories are empty, never implicit targets', (t) => {
  const { run, cache } = pluginFixture(t);
  for (const path of [join(cache, 'market/resend'), join(cache, 'market'), cache]) {
    rmSync(path, { recursive: true });
    const result = run('--apply');
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Candidates: 0.*Deleted: 0/);
  }
});

test('recheck live state before deleting and conceal inventory errors', (t) => {
  const { run, row, stale, cli, list } = pluginFixture(t);
  writeFileSync(cli, '#!/bin/sh\ncat "$HOME/list.json"\ncp "$HOME/new.json" "$HOME/list.json"\n');
  writeFileSync(join(list, '../new.json'), JSON.stringify([{ ...row, enabled: true }]));
  assert.notEqual(run('--apply').status, 0);
  assert.ok(existsSync(stale));
  writeFileSync(cli, '#!/bin/sh\nprintf "private-marker" >&2\nexit 3\n');
  const failed = run('--apply');
  assert.notEqual(failed.status, 0);
  assert.doesNotMatch(failed.stdout + failed.stderr, /private-marker/);
  assert.ok(existsSync(stale));
});

test('linked marketplaces cannot redirect deletion', (t) => {
  const { run, cache, version } = pluginFixture(t);
  const outside = version('elsewhere/resend/1.0.0');
  rmSync(join(cache, 'market'), { recursive: true });
  symlinkSync(join(cache, 'elsewhere'), join(cache, 'market'));
  assert.notEqual(run('--apply').status, 0);
  assert.ok(existsSync(outside));
});

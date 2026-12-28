import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'portable loop '));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  for (const name of ['bin/sync-run-the-loop.mjs', 'run-the-loop']) {
    cpSync(fileURLToPath(new URL('../' + name, import.meta.url)), join(root, name), { recursive: true });
  }
  const repo = join(root, 'emdash/repositories/one');
  const loop = join(repo, '.claude/run-the-loop');
  mkdirSync(loop, { recursive: true });
  function run(...args) {
    return spawnSync(process.execPath, [join(root, 'bin/sync-run-the-loop.mjs'), ...args], {
      cwd: root, env: { HOME: root, PATH: process.env.PATH }, encoding: 'utf8', timeout: 5000,
    });
  }
  return { run, root, repo, loop };
}

test('invalid targets cannot silently fall back to a fleet write', t => {
  const { run, repo, loop } = fixture(t);
  for (const args of [['--reop', repo], ['--repo'], ['--init', ''], ['--all', '--init', repo],
    ['--root', repo, '--repo', repo], ['--repo', repo, '--repo', repo]]) {
    assert.equal(run('--apply', ...args).status, 1, JSON.stringify(args));
    assert.equal(existsSync(join(loop, '_SYNCED.json')), false);
  }
});

test('an incomplete package stops before writing a single target', t => {
  const { run, root, repo, loop } = fixture(t);
  rmSync(join(root, 'run-the-loop/_templates/README.md'));
  assert.equal(run('--repo', repo, '--apply').status, 1);
  assert.equal(existsSync(join(loop, 'CONSTITUTION.md')), false);
});

test('all destinations are checked before updating shared documents', t => {
  const { run, root, loop } = fixture(t);
  const other = join(root, 'emdash/repositories/two/.claude/run-the-loop');
  mkdirSync(other, { recursive: true });
  const owned = join(other, 'BACKLOG.md');
  writeFileSync(owned, 'project notes');
  symlinkSync(owned, join(other, 'GENOME.md'));
  assert.equal(run('--all', '--apply').status, 1);
  assert.equal(readFileSync(owned, 'utf8'), 'project notes');
  assert.equal(existsSync(join(loop, 'CONSTITUTION.md')), false);
});

test('an unpacked distribution records source identity without a Git checkout', t => {
  const { run, loop } = fixture(t);
  const result = run('--all', '--apply');
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stderr, /fatal:/);
  const stamp = JSON.parse(readFileSync(join(loop, '_SYNCED.json')));
  assert.match(stamp.sourceDigest, /^[a-f0-9]{64}$/);
  assert.equal(stamp.masterSha, 'unknown');
  assert.equal(stamp.sourceDigest, JSON.parse(result.stdout).sourceDigest);
});

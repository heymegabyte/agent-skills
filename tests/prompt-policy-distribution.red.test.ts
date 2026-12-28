import assert from 'node:assert/strict';
import { linkSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

import { canonicalSourceRevision, checkManagedPolicy, ManagedPolicyError, projectManagedPolicy } from '../bin/manage-policy-blocks.ts';

const root = join(import.meta.dirname, '..');
const fixtureRoot = join(root, 'bin', '__tests__', 'fixtures', 'prompt-policy-distribution');
const cli = join(root, 'bin', 'manage-policy-blocks.ts');
const canonical = readFileSync(join(fixtureRoot, 'canonical-policy.md'), 'utf8');
function git(directory: string, ...args: string[]) {
  const result = spawnSync('git', ['-C', directory, ...args], {
    encoding: 'utf8', timeout: 10_000,
    env: { PATH: process.env.PATH, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const revision = git(root, 'rev-parse', 'HEAD');
const fixture = (name: string) => readFileSync(join(fixtureRoot, name), 'utf8');

function classification(error: unknown): string | undefined {
  return error instanceof ManagedPolicyError ? error.classification : undefined;
}

test('render binds canonical identity, digest, and selected source revision', () => {
  const projected = projectManagedPolicy('', canonical, revision);
  assert.match(projected.block, /id="emdash-operational-core" version="1\.0\.0"/);
  assert.match(projected.block, /digest="sha256:[0-9a-f]{64}"/);
  assert.match(projected.block, new RegExp(`source-revision="${revision}"`));
});

test('embedded policy source revision is stable across unrelated commits and changes with canonical policy', () => {
  const sourceRevision = canonicalSourceRevision(canonical);
  const installed = projectManagedPolicy('', canonical, sourceRevision).content;
  assert.equal(checkManagedPolicy(installed, canonical, canonicalSourceRevision(canonical)).changed, false);
  assert.equal(canonicalSourceRevision(canonical), sourceRevision, 'an unrelated checkout commit cannot affect policy projection');
  const changedCanonical = canonical.replace('Prompt Hydration', 'Prompt Hydration updated');
  assert.notEqual(canonicalSourceRevision(changedCanonical), sourceRevision);
  assert.throws(() => checkManagedPolicy(installed, changedCanonical, canonicalSourceRevision(changedCanonical)),
    (error) => classification(error) === 'foreign-managed-digest');
});

test('install projection preserves all bytes outside exact managed delimiters', () => {
  const target = fixture('target-unmanaged.md');
  const projected = projectManagedPolicy(target, canonical, revision);
  const [prefix = ''] = target.split('<!-- EMDASH:POLICY:BEGIN');
  const suffix = target.slice(target.indexOf('<!-- EMDASH:POLICY:END -->') + '<!-- EMDASH:POLICY:END -->'.length);
  assert.equal(projected.content.slice(0, prefix.length), prefix);
  assert.equal(projected.content.slice(-suffix.length), suffix);
});

for (const [name, expected] of [
  ['target-duplicate.md', 'duplicate-managed-block'],
  ['target-malformed.md', 'malformed-managed-block'],
  ['target-foreign-digest.md', 'foreign-managed-digest'],
] as const) {
  test(`${expected} fails closed`, () => {
    assert.throws(() => projectManagedPolicy(fixture(name), canonical, revision), (error) => classification(error) === expected);
  });
}

test('check accepts an exact projection and rejects drift', () => {
  const installed = projectManagedPolicy('', canonical, revision).content;
  assert.equal(checkManagedPolicy(installed, canonical, revision).changed, false);
  assert.throws(() => checkManagedPolicy(installed.replace('Prompt Hydration', 'Prompt mutation'), canonical, revision),
    (error) => classification(error) === 'managed-block-drift');
});

test('CLI install binds explicit source and revision in its receipt', t => {
  const directory = mkdtempSync(join(tmpdir(), 'managed-policy-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const output = join(directory, 'AGENTS.md');
  const run = spawnSync(process.execPath, [
    '--experimental-strip-types', cli, 'install',
    '--canonical', join(fixtureRoot, 'canonical-policy.md'),
    '--target', join(fixtureRoot, 'target-unmanaged.md'),
    '--output', output,
    '--source-root', root,
    '--expected-revision', revision,
    '--json',
  ], { encoding: 'utf8', timeout: 10_000 });
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.equal(receipt.sourceRoot, root);
  assert.equal(receipt.selectedSourceRevision, revision);
  assert.equal(receipt.sourceRevision, canonicalSourceRevision(canonical));
  assert.match(readFileSync(output, 'utf8'), /EMDASH:POLICY:BEGIN/);
});

test('CLI render is non-mutating and check validates an installed golden file', t => {
  const directory = mkdtempSync(join(tmpdir(), 'managed-policy-roundtrip-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const installed = join(directory, 'AGENTS.md');
  const common = [
    '--canonical', join(fixtureRoot, 'canonical-policy.md'),
    '--source-root', root,
    '--expected-revision', revision,
    '--json',
  ];
  const original = fixture('target-unmanaged.md');
  const render = spawnSync(process.execPath, [
    '--experimental-strip-types', cli, 'render',
    '--target', join(fixtureRoot, 'target-unmanaged.md'), ...common,
  ], { encoding: 'utf8', timeout: 10_000 });
  assert.equal(fixture('target-unmanaged.md'), original);
  assert.equal(render.status, 0, render.stderr);
  assert.match(JSON.parse(render.stdout).rendered, /digest="sha256:[0-9a-f]{64}"/);

  const install = spawnSync(process.execPath, [
    '--experimental-strip-types', cli, 'install',
    '--target', join(fixtureRoot, 'target-unmanaged.md'), '--output', installed, ...common,
  ], { encoding: 'utf8', timeout: 10_000 });
  assert.equal(install.status, 0, install.stderr);

  assert.equal(readFileSync(installed, 'utf8'), JSON.parse(render.stdout).rendered);
  const check = spawnSync(process.execPath, [
    '--experimental-strip-types', cli, 'check', '--target', installed, ...common,
  ], { encoding: 'utf8', timeout: 10_000 });
  assert.equal(check.status, 0, check.stderr);
  assert.equal(JSON.parse(check.stdout).changed, false);
});

test('CLI rejects a source revision mismatch', () => {
  const run = spawnSync(process.execPath, [
    '--experimental-strip-types', cli, 'render',
    '--canonical', join(fixtureRoot, 'canonical-policy.md'),
    '--target', join(fixtureRoot, 'target-unmanaged.md'),
    '--source-root', root,
    '--expected-revision', '0123456789abcdef0123456789abcdef01234567',
    '--json',
  ], { encoding: 'utf8', timeout: 10_000 });
  assert.notEqual(run.status, 0);
  assert.equal(JSON.parse(run.stderr).classification, 'source-revision-mismatch');
});

test('explicit prior policy permits an exact upgrade while preserving surrounding instructions', () => {
  const next = canonical.replace(/^(policy_version|version): .+$/m, '$1: 99.0.0');
  assert.notEqual(next, canonical);
  const prior = projectManagedPolicy('', canonical, revision).block;
  const target = `before\n${prior}\nafter\n`;
  assert.throws(() => projectManagedPolicy(target, next, revision), /differs from canonical/);
  const upgraded = projectManagedPolicy(target, next, revision, canonical);
  assert.equal(upgraded.content, `before\n${upgraded.block}\nafter\n`);
  assert.doesNotThrow(() => checkManagedPolicy(upgraded.content, next, revision));
  const edited = target.replace('\n<!-- EMDASH:POLICY:END', '\nlocal drift\n<!-- EMDASH:POLICY:END');
  assert.throws(() => projectManagedPolicy(edited, next, revision, canonical), /has drifted/);
});

test('CLI binds source bytes and leaves invalid install destinations intact', t => {
  const dir = mkdtempSync(join(tmpdir(), 'policy snapshot '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = join(dir, 'policy.md');
  const target = join(dir, 'target.md');
  const linked = join(dir, 'linked.md');
  const duplicate = join(dir, 'duplicate.md');
  writeFileSync(source, canonical);
  writeFileSync(target, 'preserve me', { mode: 0o600 });
  git(dir, 'init', '-q');
  git(dir, 'add', 'policy.md');
  git(dir, '-c', 'user.name=fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'core.hooksPath=/dev/null', 'commit', '-qm', 'fixture');
  const head = git(dir, 'rev-parse', 'HEAD');
  function run(status: number, path: string, ...flags: string[]) {
    const child = spawnSync(process.execPath, [cli, 'install', '--canonical', path, '--target', target,
      '--source-root', dir, '--expected-revision', head, '--json', ...flags], {
      encoding: 'utf8', timeout: 10_000, env: { PATH: process.env.PATH, HOME: dir, ...(status === 0 ? { GIT_DIR: join(dir, 'missing') } : {}) },
    });
    assert.ifError(child.error);
    assert.equal(child.status, status, child.stderr);
    return JSON.parse(child.status ? child.stderr : child.stdout);
  }
  writeFileSync(source, canonical + 'modified');
  assert.equal(run(1, source, '--in-place').classification, 'canonical-source-mismatch');
  assert.equal(readFileSync(target, 'utf8'), 'preserve me');
  writeFileSync(source, canonical);
  assert.equal(run(1, join(fixtureRoot, 'canonical-policy.md'), '--in-place').classification, 'canonical-source-mismatch');
  symlinkSync(target, linked);
  linkSync(source, duplicate);
  for (const output of [linked, duplicate, source, target]) {
    assert.equal(run(1, source, '--output', output).classification, 'unsafe-policy-output');
    assert.equal(readFileSync(target, 'utf8'), 'preserve me');
    assert.equal(readFileSync(source, 'utf8'), canonical);
  }
  assert.equal(run(0, source, '--in-place').changed, true);
  assert.equal(statSync(target).mode & 0o777, 0o600);
  const installed = statSync(target);
  assert.equal(run(0, source, '--in-place').changed, false);
  assert.equal(statSync(target).ino, installed.ino);
  assert.equal(checkManagedPolicy(readFileSync(target, 'utf8'), canonical, canonicalSourceRevision(canonical)).changed, false);
});

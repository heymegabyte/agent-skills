import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const helper = join(import.meta.dirname, '../bin/provision-oauth.sh');
const commands = [
  ['wire'],
  ['verify'],
  ['set', 'github', '--id', 'fixture', '--secret-stdin'],
  ['set', 'google', '--id', 'fixture', '--shared', '--secret-stdin', '--wrangler-login'],
];

function project(t) {
  const root = mkdtempSync(join(tmpdir(), 'provision check '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const log = join(root, 'invocations');
  writeFileSync(log, '');
  for (const name of ['curl', 'broker', 'npx', 'infisical', 'wrangler']) {
    writeFileSync(join(root, name), '#!/bin/bash\nprintf "call\\n" >> "$CALLS"\nexit 1\n', { mode: 0o700 });
  }
  function run(args, input = '') {
    const result = spawnSync('/bin/bash', [helper, ...args], {
      cwd: root, encoding: 'utf8', input, timeout: 4000,
      env: { HOME: root, PATH: root + ':/usr/bin:/bin', CALLS: log, GET_SECRET: join(root, 'broker') },
    });
    assert.ifError(result.error);
    assert.equal(readFileSync(log, 'utf8'), '', 'a provider tool was invoked');
    assert.doesNotMatch(result.stderr + result.stdout, /private-marker/);
    return result;
  }
  function protectedTarget(...args) {
    const guide = run(['checklist', ...args]);
    assert.equal(guide.status, 0, guide.stderr);
    assert.deepEqual(guide.stderr.match(/https:\/\/[^\s]+\/api\/auth\/[^\s]+/g), [
      'https://post.vision/api/auth/callback/google',
      'https://post.vision/api/auth/callback/github',
    ]);
    for (const expected of ['Post Vision LLC', 'Megabyte Labs', 'post.vision', 'Production',
      'post-vision-workers', 'post-vision', 'deletion protection', 'disabled']) {
      assert.ok(guide.stderr.includes(expected), expected);
    }
    assert.doesNotMatch(guide.stderr, /--shared|provision-oauth.sh set|secret put/);
    for (const cmd of commands) {
      for (const input of ['', 'private-marker\n']) {
        const stopped = run([...cmd, ...args], input);
        assert.equal(stopped.status, 1, stopped.stderr);
        assert.match(stopped.stderr, /Post Vision.*native sync/);
        assert.doesNotMatch(stopped.stderr, /Missing secret|authorization redirect verified/);
      }
    }
  }
  return { root, run, protectedTarget };
}

test('protected host and canonical alias use a single native checklist', t => {
  const { protectedTarget } = project(t);
  for (const domain of ['post.vision', 'WWW.Post.Vision', 'POST.VISION']) {
    protectedTarget('--domain', domain);
  }
});

test('a domain override cannot reroute a renamed checkout or its subdirectory', t => {
  const { root, protectedTarget } = project(t);
  const dir = join(root, 'new location');
  mkdirSync(dir);
  mkdirSync(join(dir, 'worker'));
  symlinkSync(join(dir, 'worker'), join(root, 'alias'));
  writeFileSync(join(dir, 'wrangler.jsonc'), '{\n // preview\n "name": "post-vision",\n}\n');
  protectedTarget('--dir', dir);
  protectedTarget('--dir', join(root, 'alias'), '--domain', 'legacy.example');
});

test('recognize a project directory, TOML and JSON route declarations independently', t => {
  const { root, protectedTarget } = project(t);
  mkdirSync(join(root, 'post.vision'));
  protectedTarget('--dir', join(root, 'post.vision'), '--domain', 'legacy.example');
  writeFileSync(join(root, 'wrangler.toml'), 'name = "post-vision"\n');
  protectedTarget('--domain', 'legacy.example');
  rmSync(join(root, 'wrangler.toml'));
  writeFileSync(join(root, 'wrangler.json'), '{"routes":[{"pattern":"www.post.vision/*"}]}');
  protectedTarget('--domain', 'legacy.example');
});

test('unreadable configuration is never permission to dispatch', t => {
  const { root, run } = project(t);
  symlinkSync('missing-config', join(root, 'wrangler.jsonc'));
  const result = run(['wire', '--domain', 'legacy.example']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Cannot verify/);
});

test('unrelated names keep the legacy route contract', t => {
  const { root, run } = project(t);
  writeFileSync(join(root, 'wrangler.jsonc'), '{"name":"post-vision-test"}');
  for (const domain of ['notpost.vision', 'post.vision.example', 'another.example']) {
    const result = run(['checklist', '--domain', domain]);
    assert.equal(result.status, 0);
    assert.ok(result.stderr.includes('https://' + domain + '/api/auth/google/callback'));
  }
});

test('the physical alias stays protected without Wrangler configuration', t => {
  const { root, protectedTarget } = project(t);
  const dir = join(root, 'WWW.Post.Vision');
  mkdirSync(dir);
  protectedTarget('--dir', dir);
  protectedTarget('--dir', dir, '--domain', 'legacy.example');
});

test('an independent Worker ignores incidental parent configuration', t => {
  const { root, run } = project(t);
  writeFileSync(join(root, 'wrangler.toml'), '# see post.vision\n');
  const dir = join(root, 'legacy.example');
  mkdirSync(dir);
  writeFileSync(join(dir, 'wrangler.toml'), 'name = "legacy"\n');
  const result = run(['checklist', '--dir', dir]);
  assert.equal(result.status, 0);
  assert.ok(result.stderr.includes('https://legacy.example/api/auth/google/callback'));
});

test('a failed configuration scan stops before legacy dispatch', t => {
  const { root, run } = project(t);
  writeFileSync(join(root, 'wrangler.toml'), 'name = "legacy"\n');
  writeFileSync(join(root, 'grep'), '#!/bin/bash\nexit 2\n', { mode: 0o700 });
  const result = run(['wire', '--domain', 'legacy.example']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Cannot verify local Worker configuration/);
});

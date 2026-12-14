import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/install-lint-stack.sh', import.meta.url));
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'lint bootstrap '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const project = join(dir, 'app with spaces');
  const tools = join(dir, 'tools');
  mkdirSync(project);
  mkdirSync(tools);
  const write = (file, text) => writeFileSync(join(project, file), text);
  const read = file => readFileSync(join(project, file), 'utf8');
  const log = join(dir, 'calls');
  writeFileSync(log, '');
  for (const name of ['npm', 'npx', 'pnpm', 'yarn', 'bun', 'brew', 'lefthook']) {
    writeFileSync(join(tools, name), '#!/bin/sh\nprintf "%s %s\\n" "' + name + '" "$*" >> "$LOG"\n' +
      'if [ "$FAIL" = "' + name + '" ]; then exit 19; fi\n', { mode: 0o755 });
  }
  const env = { HOME: dir, PATH: [tools, dirname(process.execPath), '/usr/bin', '/bin'].join(':'), LOG: log };
  function run(args = [], { entry = cli, fail = '' } = {}) {
    const result = spawnSync('/bin/bash', [entry, project, ...args], {
      cwd: dir, env: { ...env, FAIL: fail }, encoding: 'utf8', timeout: 20000,
    });
    assert.ifError(result.error);
    return result;
  }
  const backups = () => readdirSync(project).filter(name => name.startsWith('.lint-stack-backup-'));
  return { dir, project, env, write, read, run, backups, calls: () => readFileSync(log, 'utf8') };
}

test('relative and linked entry points work outside the source tree', t => {
  const f = fixture(t);
  f.write('hello.py', '');
  for (const entry of [relative(realpathSync(f.dir), cli), 'link.sh']) {
    if (entry === 'link.sh') symlinkSync(cli, join(f.dir, entry));
    const result = f.run(['--config-only'], { entry });
    assert.equal(result.status, 0, result.stderr);
  }
  assert.match(f.read('pyproject.toml'), /tool.ruff/);
  assert.deepEqual(f.backups(), []);
  assert.equal(f.calls(), '');
});

test('preserve scripts, adapter and configs and make a single backup per changed run', t => {
  const f = fixture(t);
  const manifest = JSON.stringify({ scripts: { lint: 'custom' }, config: { commitizen: { path: 'custom' } } });
  f.write('package.json', manifest);
  f.write('.editorconfig', 'custom');
  f.write('eslint.config.js', 'export default []');
  f.write('.prettierrc.cjs', 'module.exports = {}');
  for (let i = 0; i < 2; i++) {
    const result = f.run(['--config-only']);
    assert.equal(result.status, 0, result.stderr);
    const pkg = JSON.parse(f.read('package.json'));
    assert.equal(pkg.scripts.lint, 'custom');
    assert.equal(pkg.config.commitizen.path, 'custom');
    assert.ok(pkg.scripts.format);
    assert.equal(f.read('.editorconfig'), 'custom');
    assert.ok(!existsSync(join(f.project, 'eslint.config.mjs')));
    assert.equal(f.backups().length, 1);
    assert.equal(f.read(join(f.backups()[0], 'package.json')), manifest);
  }
  assert.equal(f.calls(), '');
  assert.equal(f.run(['--config-only', '--replace']).status, 0);
  assert.equal(f.backups().length, 2);
  assert.ok(f.backups().some(b => existsSync(join(f.project, b, '.prettierrc.cjs'))));
  assert.notEqual(f.read('.editorconfig'), 'custom');
  assert.equal(JSON.parse(f.read('package.json')).config.commitizen.path, 'cz-emoji');
});

test('reject invalid inputs before writing even the first config', t => {
  for (const [name, value, args] of [
    ['package.json', '{', []], ['package.json', '{"scripts":[]}', []],
    ['package.json', '{"scripts":{},"scripts":{}}', []],
    ['package.json', '{"packageManager":"yarn@4.0.0"}', []],
    ['package.json', '{}', ['another']], ['package.json', '{}', ['--unknown']],
  ]) {
    const f = fixture(t);
    f.write(name, value);
    if (value.includes('yarn')) f.write('package-lock.json', '{}');
    assert.notEqual(f.run(args).status, 0);
    assert.ok(!existsSync(join(f.project, 'lefthook.yml')));
    assert.equal(f.calls(), '');
  }
  const f = fixture(t);
  symlinkSync(f.dir, join(f.project, '.semgrep'));
  assert.notEqual(f.run(['--replace']).status, 0);
  assert.ok(!existsSync(join(f.dir, 'baseline.yml')));
  assert.ok(!existsSync(join(f.project, 'lefthook.yml')));
});

test('respect manager metadata, existing dependencies and subprocess failures', t => {
  for (const pm of ['npm', 'bun', 'yarn', 'pnpm']) {
    const f = fixture(t);
    f.write('package.json', JSON.stringify({ packageManager: pm + '@1.0.0', devDependencies: { prettier: '3.7.0' } }));
    const result = f.run([], { fail: pm });
    assert.notEqual(result.status, 0);
    assert.match(f.calls(), new RegExp('^' + pm + ' '));
    assert.doesNotMatch(f.calls(), / prettier@/);
    assert.doesNotMatch(result.stderr, /Lint stack installed/);
  }
});

test('dependency and hook setup stays scoped to the Git root', t => {
  const f = fixture(t);
  f.write('package.json', '{}');
  f.write('pnpm-lock.yaml', '');
  const git = (...args) => spawnSync('git', args, { cwd: f.project, env: f.env, encoding: 'utf8' });
  assert.equal(git('init', '-q', f.dir).status, 0);
  assert.equal(f.run().status, 0);
  assert.match(f.calls(), /^pnpm add /);
  assert.doesNotMatch(f.calls(), /lefthook install/);
  assert.equal(git('config', '--local', '--get', 'commit.template').status, 1);
  assert.equal(git('init', '-q').status, 0);
  assert.notEqual(f.run([], { fail: 'lefthook' }).status, 0);
  assert.match(f.calls(), /lefthook install/);
});

test('preview performs no writes and custom Git settings survive installation', t => {
  const f = fixture(t);
  f.write('package.json', '{}');
  assert.equal(f.run(['--dry-run', '--install-deps']).status, 0);
  assert.deepEqual(readdirSync(f.project), ['package.json']);
  assert.equal(f.calls(), '');
  const git = (...args) => spawnSync('git', args, { cwd: f.project, env: f.env, encoding: 'utf8' });
  assert.equal(git('init', '-q').status, 0);
  assert.equal(git('config', 'core.hooksPath', 'custom-hooks').status, 0);
  assert.equal(git('config', 'commit.template', 'custom-message').status, 0);
  const result = f.run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(f.calls(), /^npm install /);
  assert.doesNotMatch(f.calls(), /lefthook install/);
  assert.equal(git('config', 'commit.template').stdout.trim(), 'custom-message');
  assert.equal(git('config', 'core.hooksPath').stdout.trim(), 'custom-hooks');
});

test('keep an existing Git hook and protect lockfiles on manager failure', t => {
  const f = fixture(t);
  f.write('package.json', '{}');
  f.write('package-lock.json', '{"lockfileVersion":3}');
  assert.equal(f.run([], { fail: 'npm' }).status, 1);
  assert.equal(f.read(join(f.backups()[0], 'package-lock.json')), f.read('package-lock.json'));
  assert.equal(spawnSync('git', ['init', '-q'], { cwd: f.project, env: f.env }).status, 0);
  f.write('.git/hooks/pre-commit', 'custom hook');
  assert.equal(f.run().status, 0);
  assert.doesNotMatch(f.calls(), /lefthook install/);
  assert.equal(f.read('.git/hooks/pre-commit'), 'custom hook');
});

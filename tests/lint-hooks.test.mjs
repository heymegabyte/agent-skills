import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const stack = fileURLToPath(new URL('../templates/lint-stack/', import.meta.url));
const modules = process.env.LINT_HOOK_NODE_MODULES;
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'lint hooks '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const bin = join(cwd, 'bin');
  mkdirSync(bin);
  symlinkSync(process.execPath, join(bin, 'node'));
  mkdirSync(join(cwd, '.lint-stack'));
  for (const file of ['commitlint.config.cjs', 'lefthook.yml', '.czrc']) {
    copyFileSync(join(stack, file), join(cwd, file));
  }
  copyFileSync(join(stack, 'scripts/gitmoji-enforce.sh'), join(cwd, '.lint-stack/gitmoji-enforce.sh'));
  if (modules) symlinkSync(resolve(modules), join(cwd, 'node_modules'), 'dir');
  const run = (command, args, input = '') => {
    const result = spawnSync(command, args, {
      cwd,
      encoding: 'utf8',
      input,
      timeout: 15000,
      env: {
        PATH: [bin, '/usr/bin', '/bin'].join(delimiter),
        HOME: cwd,
        FORCE_COLOR: '1',
        npm_config_offline: 'true',
      },
    });
    assert.ifError(result.error);
    return result;
  };
  return { cwd, run };
}

test('isolated shell hooks use the parent Node runtime even with a shim first', (t) => {
  const shim = mkdtempSync(join(tmpdir(), 'node shim '));
  t.after(() => rmSync(shim, { recursive: true, force: true }));
  writeFileSync(join(shim, 'node'), '#!/bin/sh\necho "unexpected node shim" >&2\nexit 73\n', { mode: 0o700 });
  const original = process.env.PATH;
  try {
    process.env.PATH = [shim, '/usr/bin', '/bin'].join(delimiter);
    const { cwd, run } = fixture(t);
    const child = run('bash', ['-c', 'node -p "JSON.stringify([process.execPath, process.env.HOME])"']);
    assert.equal(child.status, 0, child.stderr);
    assert.deepEqual(JSON.parse(child.stdout), [process.execPath, cwd]);
  } finally {
    if (original === undefined) delete process.env.PATH;
    else process.env.PATH = original;
  }
});

test('serialize staged writers and reserve push arguments for outgoing workflows', () => {
  const config = readFileSync(join(stack, 'lefthook.yml'), 'utf8');
  const [commit, push] = config.split('\npre-push:');
  assert.match(commit, /pre-commit:\s+parallel: false/);
  const priorities = [...commit.split('commit-msg:')[0].matchAll(/priority: (\d+)/g)].map((match) => Number(match[1]));
  assert.deepEqual(
    priorities.sort((a, b) => a - b),
    Array.from({ length: 12 }, (_, index) => index + 1),
  );
  assert.match(commit, /bash \.lint-stack\/gitmoji-enforce\.sh \{1\}/);
  assert.match(push, /parallel: true/);
  assert.doesNotMatch(push, /staged_files|\| tee/);
  assert.match(push, /--check \{push_files\}/);
  for (const name of ['semgrep', 'jscpd', 'knip']) assert.ok(push.includes(`log-check.sh ${name} `));
});

test('log plain diagnostics, propagate failures and never overwrite a previous log', (t) => {
  const { cwd, run } = fixture(t);
  const check = join(stack, 'scripts/log-check.sh');
  for (const status of [37, 0]) {
    const result = run('bash', [
      check,
      'sample',
      'bash',
      '-c',
      'test -z "$FORCE_COLOR" && test "$NO_COLOR" = 1 || exit 4; printf "%s\\n" "$1" >&2; exit "$2"',
      '_',
      'diagnostic with spaces',
      String(status),
    ]);
    assert.equal(result.status, status, result.stderr);
    assert.equal(result.stdout, 'diagnostic with spaces\n');
  }
  const history = join(cwd, '.lint-history');
  const files = readdirSync(history);
  assert.equal(files.length, 2);
  for (const file of files) {
    assert.match(file, /^sample-.*\.log$/);
    assert.equal(readFileSync(join(history, file), 'utf8'), 'diagnostic with spaces\n');
  }
  assert.notEqual(run('bash', [check, '../escape', 'true']).status, 0);
  writeFileSync(join(cwd, 'tee'), '#!/bin/sh\nexit 23\n', { mode: 0o700 });
  const failure = run('bash', ['-c', 'PATH="$PWD:$PATH" bash "$1" sample true', '_', check]);
  assert.equal(failure.status, 23);
});

const messages = [
  ['✨ feat(ui): add search', true],
  [':bug: fix: repair cache', true],
  ['♻️ refactor!: migrate API', true],
  ['👩‍💻 docs:  explain usage', true],
  ["Merge branch 'main'", true],
  ['Revert "feat: prior"', true],
  ['fixup! previous', true],
  ['fix: no emoji', false],
  ['✨ missing type', false],
  [':bug: fix: ', false],
  ['✨ feat(): bad scope', false],
  ['1 fix: pseudo emoji', false],
];

test('portable gate accepts conventional emoji headers and generated messages', (t) => {
  const { cwd, run } = fixture(t);
  for (const [header, valid] of [...messages, ['', false]]) {
    writeFileSync(join(cwd, 'commit message'), header + '\n');
    const result = run('bash', ['.lint-stack/gitmoji-enforce.sh', 'commit message']);
    assert.equal(result.status === 0, valid, header + result.stderr);
  }
});

test('pinned executable controls in an isolated project', { skip: !modules }, (t) => {
  const { run } = fixture(t);
  assert.equal(run('git', ['init', '--quiet']).status, 0);
  const validation = run('node_modules/.bin/lefthook', ['validate']);
  assert.equal(validation.status, 0, validation.stderr + validation.stdout);
  for (const [header, valid] of [...messages, ['✨ unknown: unsupported', false]]) {
    const result = run('node_modules/.bin/commitlint', [], header + '\n');
    assert.equal(result.status === 0, valid, header + result.stdout + result.stderr);
  }
});

test('pinned cz-emoji formats a real choice accepted by both checks', { skip: !modules }, (t) => {
  const { cwd, run } = fixture(t);
  const adapter = run(process.execPath, [
    '-e',
    `
    const assert = require('node:assert/strict');
    Object.defineProperty(process.stdout, 'columns', { value: 120 });
    async function prompt([type, scope, subject]) {
      assert.equal(scope.when, false);
      const choices = await type.source();
      assert.equal(choices.length, 11);
      const answers = { type: choices[0].value };
      return { ...answers, subject: subject.filter('add search', answers) };
    }
    prompt.registerPrompt = () => {};
    require('cz-emoji').prompter({ prompt }, message => process.stdout.write(message));
  `,
  ]);
  assert.equal(adapter.status, 0, adapter.stderr);
  assert.match(adapter.stdout, /^✨ feat: +add search$/);
  writeFileSync(join(cwd, 'message'), adapter.stdout);
  assert.equal(run('bash', ['.lint-stack/gitmoji-enforce.sh', 'message']).status, 0);
  const lint = run('node_modules/.bin/commitlint', [], adapter.stdout);
  assert.equal(lint.status, 0, lint.stdout + lint.stderr);
});

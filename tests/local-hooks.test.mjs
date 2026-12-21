import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const config = join(root, 'lefthook.yml');
const binary = process.env.LEFTHOOK_BIN || 'lefthook';
const available = spawnSync(binary, ['version']).status === 0;
const options = { skip: available ? false : 'Set LEFTHOOK_BIN to run isolated Lefthook checks' };

test('hook Markdown version and autofix staging match repository policy', () => {
  const yaml = readFileSync(config, 'utf8');
  const lint = readFileSync(join(root, 'bin/lint-all.sh'), 'utf8');
  const version = lint.match(/markdownlint-cli2@[\d.]+/)[0];
  assert.ok(yaml.includes(version + ' --fix {staged_files}'));
  const fixers = yaml.split(/^    (?=\S)/m).filter(block => block.includes('stage_fixed: true'));
  assert.deepEqual(fixers.map(block => block.split(':')[0]).sort(), ['markdownlint', 'ruff', 'shfmt']);
});

function fixture(t, { ruff = true } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'local-hooks-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const bin = join(cwd, 'tools');
  mkdirSync(bin);
  copyFileSync(config, join(cwd, 'lefthook.yml'));
  const locate = name => spawnSync('which', [name], { encoding: 'utf8' }).stdout.trim();
  const runner = binary.includes('/') ? binary : locate(binary);
  for (const name of ['sh', 'git', 'sleep']) symlinkSync(locate(name), join(bin, name));
  const env = { PATH: bin, HOME: cwd, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' };
  function run(command, args, extra = {}) {
    const result = spawnSync(command, args, { cwd, env: { ...env, ...extra }, encoding: 'utf8', timeout: 10000 });
    assert.ifError(result.error);
    return result;
  }
  assert.equal(run('git', ['init', '--quiet', '--template=']).status, 0);
  const validation = run(runner, ['validate']);
  assert.equal(validation.status, 0, validation.stdout + validation.stderr);
  for (const name of ['npx', 'shfmt', 'shellcheck', 'node', 'actionlint', 'python3', ...(ruff ? ['ruff'] : [])]) {
    writeFileSync(join(bin, name), `#!/bin/sh
set -eu
tool=${name}
case "$tool" in
  npx|shfmt) sleep 0.15 ;;
esac
for arg in "$@"; do tool="$tool|$arg"; done
printf '%s\\n' "$tool" >> calls
if [ "${name}" = "${'$'}{FAIL_TOOL:-}" ]; then exit 1; fi
`, { mode: 0o755 });
  }
  return (paths, extra) => {
    for (const file of paths) {
      mkdirSync(dirname(join(cwd, file)), { recursive: true });
      writeFileSync(join(cwd, file), 'fixture\n');
    }
    const result = run(runner, ['run', 'pre-commit', '--no-auto-install', '--no-stage-fixed', '--skip-lfs',
      '--no-tty', ...paths.flatMap(file => ['--file', file])], extra);
    assert.equal(existsSync(join(cwd, '.git/hooks/pre-commit')), false);
    assert.equal(existsSync(join(cwd, '.git/index')), false);
    const calls = existsSync(join(cwd, 'calls')) ? readFileSync(join(cwd, 'calls'), 'utf8').trim().split('\n') : [];
    return { status: result.status, calls, log: result.stdout + result.stderr };
  };
}

test('formatting completes before readers and all seven gates receive their files', options, t => {
  const result = fixture(t)(['rules/a rule.md', 'bin/a script.sh', 'bin/a tool.py', '.github/workflows/a workflow.yaml']);
  assert.equal(result.status, 0, result.log);
  const { calls } = result;
  assert.equal(calls.length, 8, result.log + calls);
  const shell = calls.indexOf('shfmt|-i|2|-ci|-bn|-w|bin/a script.sh');
  const markdown = calls.findIndex(call => call.startsWith('npx|') && call.endsWith('|--fix|rules/a rule.md'));
  assert.ok(shell >= 0 && shell < calls.indexOf('shellcheck|-x|-S|warning|bin/a script.sh'), calls.join('\n'));
  assert.ok(markdown >= 0 && markdown < calls.indexOf('node|scripts/validate-packs.mjs'), calls.join('\n'));
  assert.ok(calls.includes('ruff|check|--fix|bin/a tool.py'));
  assert.ok(calls.includes('ruff|format|bin/a tool.py'));
  assert.ok(calls.includes('actionlint|.github/workflows/a workflow.yaml'));
  assert.ok(calls.includes('node|scripts/sha-pin-actions.mjs|--check|.github/workflows/a workflow.yaml'));
});

test('Python compilation remains available without Ruff', options, t => {
  const result = fixture(t, { ruff: false })(['scripts/check.py']);
  assert.equal(result.status, 0, result.log);
  assert.deepEqual(result.calls, ['python3|-m|py_compile|scripts/check.py']);
});

test('a failed workflow validator blocks the hook', options, t => {
  const result = fixture(t)(['.github/workflows/publish.yml'], { FAIL_TOOL: 'actionlint' });
  assert.ok(result.calls.includes('actionlint|.github/workflows/publish.yml'), result.log);
  assert.notEqual(result.status, 0);
});

test('pack declarations and numbered category skills each trigger pack validation', options, t => {
  for (const file of ['_packs/local.yml', '01-example/SKILL.md']) {
    const result = fixture(t)([file]);
    assert.equal(result.status, 0, result.log);
    assert.ok(result.calls.includes('node|scripts/validate-packs.mjs'), file + result.log);
  }
});

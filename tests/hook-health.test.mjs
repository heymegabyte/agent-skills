import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/hook-health.mjs', import.meta.url));
const command = (value, args) => ({ type: 'command', command: value, args });
const catalog = (...hooks) => ({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks }] } });
const summary = (result, label) => Number(result.stdout.match(new RegExp(label + ':\\s*(\\d+)'))?.[1]);

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'hook health '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (name, value) => {
    const file = join(root, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
    return file;
  };
  const run = (...args) => {
    const result = spawnSync(process.execPath, args, {
      cwd: root, encoding: 'utf8', timeout: 20000, maxBuffer: 4 * 1024 * 1024,
      env: { HOME: root, PATH: '/usr/bin:/bin', CLAUDE_PLUGIN_DATA: join(root, 'data') },
    });
    assert.ifError(result.error);
    return result;
  };
  const inspect = (settings, ...args) => run(cli, write('.claude/settings.json', settings), ...args);
  return { root, write, run, inspect };
}

test('quoted shell paths, direct commands with arguments and interpreter options', t => {
  const f = fixture(t);
  const path = f.write('scripts/my hook.mjs', '');
  f.write('scripts/verify.py', '');
  f.write('scripts/direct.sh', '');
  const result = f.inspect(catalog(
    command('node "' + path + '" --verbose'),
    command('python3 -I -B "$HOME/scripts/verify.py"'),
    command('./scripts/direct.sh --path /pretend/missing.sh'),
    command('bash "${CLAUDE_PROJECT_DIR}/scripts/direct.sh"'),
    command('node "./scripts/my hook.mjs" 2>/dev/null || true'),
    command('~/scripts/direct.sh --key hidden-fixture'),
    { type: 'prompt', prompt: 'ignored' },
  ), '--ci');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(summary(result, 'Total hook entries'), 6);
  assert.equal(summary(result, 'Found on disk'), 6);
  assert.doesNotMatch(result.stdout, /hidden-fixture/);
});

test('shell fallbacks and exec form cannot mask missing scripts in CI', t => {
  const f = fixture(t);
  const settings = catalog(
    command('node "$HOME/absent.mjs" 2>/dev/null || true'),
    command('python3', ['${CLAUDE_PROJECT_DIR}/missing hook.py']),
    command('node', ['${CLAUDE_PLUGIN_DATA}/file.js']),
    command('bash ./lost.sh'),
    command('./.claude'),
  );
  const normal = f.inspect(settings);
  assert.equal(normal.status, 0);
  assert.equal(summary(normal, 'Missing files'), 5);
  const ci = f.inspect(settings, '--ci');
  assert.equal(ci.status, 1);
  assert.match(ci.stderr, /5 hook file/);
});

test('packaged fallback resolves plugin paths and checkout settings take precedence', t => {
  const f = fixture(t);
  const copy = f.write('bin/hook-health.mjs', '');
  copyFileSync(cli, copy);
  f.write('hooks/hook.sh', '');
  f.write('hooks/hooks.json', catalog(
    command('bash "${CLAUDE_PLUGIN_ROOT}/hooks/hook.sh"'),
    command('bash', ['${CLAUDE_PLUGIN_ROOT}/hooks/hook.sh']),
  ));
  const plugin = f.run(copy, '--ci');
  assert.equal(plugin.status, 0, plugin.stderr);
  assert.equal(summary(plugin, 'Found on disk'), 2);
  f.write('settings.json', catalog(command('./missing')));
  assert.equal(f.run(copy, '--ci').status, 1);
});

test('inline or dynamic commands are never evaluated or reproduced', t => {
  const f = fixture(t);
  const result = f.inspect(catalog(
    command('echo hidden-fixture | cat'),
    command('CONFIG=hidden-fixture/token node ./run.js'),
    command('node https://example.invalid/hidden-fixture'),
    command('node missing.js --format builtin | sort'),
    { ...command('node hidden-fixture.ps1'), shell: 'powershell' },
    command('node -e "hidden-fixture"'),
    command('node -p "hidden-fixture"'),
    command('python3 -m hidden-fixture'),
    command('bash -c "touch ran"'),
    command('node "$(touch ran)"'),
    command('echo hello && touch ran'),
    command('node "$UNKNOWN/hidden-fixture.js"'),
    command('node', ['-e', 'hidden-fixture']),
  ), '--ci');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(summary(result, 'Inline / no-file'), 13);
  assert.equal(summary(result, 'Found on disk'), 0);
  assert.match(result.stdout, /unchecked/i);
  assert.doesNotMatch(result.stdout + result.stderr, /hidden-fixture/);
  assert.ok(!existsSync(join(f.root, 'ran')));
});

test('invalid groups, command arguments and CLI options cannot pass CI', t => {
  const f = fixture(t);
  for (const settings of [
    null, [], { hooks: [] }, { hooks: { Stop: {} } }, { hooks: { Stop: [null] } },
    { hooks: { Stop: [{ matcher: 1, hooks: [] }] } }, { hooks: { Stop: [{}] } },
    catalog({}), catalog(command(null)), catalog(command('node', [42])), catalog(command('node', 'file.js')),
    '{"hidden-fixture": invalid',
  ]) {
    const result = f.inspect(settings, '--ci');
    assert.equal(result.status, 1);
    assert.ok(result.stderr.trim());
    assert.doesNotMatch(result.stderr + result.stdout, /hidden-fixture|at file:\/\//);
  }
  assert.equal(f.inspect({}, '--ci').status, 0);
  assert.notEqual(f.inspect({}, '--ci', '--unknown').status, 0);
  assert.notEqual(f.inspect({}, '--ci', 'another.json').status, 0);
  assert.equal(f.run(cli, 'missing.json', '--ci').status, 1);
});

test('selectable log reports only the last ten lines without echoing text', t => {
  const f = fixture(t);
  const log = f.write('test.log', ['ERROR old', 'x'.repeat(100000), 'ERROR hidden-fixture', 'FAILED hidden-fixture', ...Array(8).fill('ok')].join('\r\n') + '\r\n');
  const report = f.inspect({}, '--ci', '--log-file', log);
  assert.equal(report.status, 0);
  assert.match(report.stdout, /2.*10 lines/);
  assert.doesNotMatch(report.stdout + report.stderr, /hidden-fixture/);
  f.write('test.log', '');
  assert.match(f.inspect({}, '--log-file', log).stdout, /0 lines/);
  f.write('test.log', 'x'.repeat(100000));
  assert.match(f.inspect({}, '--log-file', log).stdout, /truncated/i);
  assert.match(f.inspect({}, '--log-file', 'missing.log').stdout, /not found/i);
});

test('default log honors the rotation path in the selected home', t => {
  const f = fixture(t);
  f.write('.claude/hooks/.hook-execution.log', 'ERROR hidden-fixture');
  const result = f.inspect({}, '--log');
  assert.equal(result.status, 0);
  assert.match(result.stdout, /1.*1 line/);
  assert.doesNotMatch(result.stdout + result.stderr, /hidden-fixture/);
});

test('large CI tables include the final summary', t => {
  const f = fixture(t);
  const result = f.inspect(catalog(...Array(1600).fill(command('./absent.sh'))), '--ci');
  assert.equal(result.status, 1);
  assert.ok(Buffer.byteLength(result.stdout) > 65536);
  assert.equal(summary(result, 'Missing files'), 1600);
});

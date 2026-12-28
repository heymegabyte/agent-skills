import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const bin = join(import.meta.dirname, '../bin');
function fixture(t, overrides = {}) {
  const root = mkdtempSync(join(tmpdir(), 'provider fixtures '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  symlinkSync(process.execPath, join(root, 'node'));
  // Restrict command discovery to the fixture and standard system utilities.
  const log = join(root, 'log');
  writeFileSync(log, '');
  const scripts = {
    claude: `case "$*" in
      --version) printf '2.3.4 (Claude Code)\\n' ;;
      'auth status') printf '{"loggedIn":true,"account":"DO_NOT_PRINT"}' ;;
      *) exit 4 ;;
    esac`,
    codex: `case "$*" in
      --version) printf 'codex-cli 1.2.3\\n' ;;
      'login status') printf 'Logged in using ChatGPT\\n' >&2 ;;
      *) exit 4 ;;
    esac`,
    agy: `case "$*" in
      --version) printf '1.2.3\\n' ;;
      'login --status') printf 'DO_NOT_PRINT' ;;
      *) exit 4 ;;
    esac`,
    opencode: `case "$*" in
      --version) printf '1.0.0\\n' ;;
      models) printf 'vendor/deepseek-v4-pro\\nvendor/deepseek-v4-pro\\nwarning: DO_NOT_PRINT deepseek\\nvendor/other\\nvendor/deepseek-flash' ;;
      *) exit 4 ;;
    esac`,
    'get-secret': 'test "$*" = "--exists DEEPSEEK_API_KEY"',
    ...overrides,
  };
  for (const [name, body] of Object.entries(scripts)) {
    if (body === null) continue;
    writeFileSync(join(root, name), `#!/bin/sh
printf '%s %s\\n' '${name}' "$*" >> "$LOG"
if [ -n "$CODEX_API_KEY$OPENAI_API_KEY$ANTHROPIC_API_KEY$ANTHROPIC_AUTH_TOKEN" ]; then printf 'LEAK\\n' >> "$LOG"; fi
${body}
`, { mode: 0o755 });
  }
  function run(args = [], env = {}, entry = 'provider-capability.sh') {
    const result = spawnSync('/bin/bash', [join(bin, entry), ...args], {
      cwd: root, env: { HOME: root, PATH: root + ':/usr/bin:/bin', LOG: log, ...env }, timeout: 30000, encoding: 'utf8',
    });
    assert.ifError(result.error);
    assert.doesNotMatch(result.stdout + result.stderr, /DO_NOT_PRINT/);
    return result;
  }
  function report(env) {
    const result = run([], env);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  }
  return { report, run, calls: () => readFileSync(log, 'utf8') };
}

test('separate executable discovery, sign-in and catalog evidence', t => {
  const f = fixture(t);
  const data = f.report();
  assert.equal(data.policy_ok, true);
  assert.equal(data.claude.authenticated, true);
  assert.equal(data.codex.authenticated, true);
  assert.equal(data.agy.authenticated, true);
  assert.deepEqual(data.opencode.deepseek_models, ['vendor/deepseek-v4-pro', 'vendor/deepseek-flash']);
  assert.equal(data.opencode.available, true);
  assert.match(f.calls(), /^agy login --status$/m);
  assert.deepEqual(f.calls().split('\n').filter(l => l.startsWith('get-secret ')), ['get-secret --exists DEEPSEEK_API_KEY']);
});

test('quiet mode runs only the presence check', t => {
  const f = fixture(t);
  assert.equal(f.run(['--quiet']).stdout, 'true\n');
  assert.equal(f.calls(), 'get-secret --exists DEEPSEEK_API_KEY\n');
});

test('failed, misleading or oversized output is never accepted as availability', t => {
  const f = fixture(t, {
    codex: 'printf "Logged in using ChatGPT"; exit 3',
    claude: 'printf "not JSON DO_NOT_PRINT"',
    agy: 'exit 1',
    opencode: 'printf "vendor/deepseek-v4-pro"; exit 8',
  });
  const report = f.report();
  assert.equal(report.codex.available, false);
  assert.equal(report.opencode.available, false);
  assert.equal(report.claude.authenticated, false);
  assert.equal(report.agy.authenticated, false);
  assert.equal(report.agy.installed, true);
  const large = fixture(t, { codex: 'head -c 400000 /dev/zero' });
  assert.equal(large.report().codex.available, false);
});

test('empty installations produce complete negative signals', t => {
  const f = fixture(t, { claude: null, codex: null, agy: null, opencode: null, 'get-secret': null });
  const report = f.report();
  for (const key of ['claude', 'codex', 'opencode', 'agy']) assert.equal(report[key].installed, false);
  assert.equal(report.policy_ok, false);
  assert.equal(report.deepseek.present, false);
  assert.equal(f.calls(), '');
});

test('children do not inherit billing overrides and status text is never echoed', t => {
  const f = fixture(t, { codex: 'printf "Logged in using API key DO_NOT_PRINT"' });
  for (const name of ['OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN']) {
    const data = f.report({ [name]: 'DO_NOT_PRINT' });
    assert.equal(data.policy_ok, false);
    assert.equal(data.codex.available, false);
  }
  assert.doesNotMatch(f.calls(), /LEAK/);
});

test('only read-only Antigravity diagnostics pass through the launcher', t => {
  const f = fixture(t, { agy: 'exit 17' });
  const launch = (...args) => f.run(['agy', ...args], {}, 'with-subscription-cli.sh');
  assert.equal(launch('login', '--status').status, 17);
  assert.equal(launch('--version').status, 17);
  for (const args of [[], ['login'], ['login --status'], ['login', '--status', 'extra'], ['logout']]) {
    assert.equal(launch(...args).status, 2);
  }
  assert.equal(f.calls(), 'agy login --status\nagy --version\n');
});

test('a hanging broker yields a negative verdict without a login', t => {
  const f = fixture(t, { 'get-secret': 'exec sleep 30' });
  assert.equal(f.run(['--quiet']).stdout, 'false\n');
  assert.equal(f.calls(), 'get-secret --exists DEEPSEEK_API_KEY\n');
});

test('subscription launcher preserves arguments and exit status, excluding billing overrides', t => {
  const body = 'test "$#" = 2 && test "$1" = "path with spaces" && test "$2" = "*" || exit 20\n' +
    'test -z "$ANTHROPIC_API_KEY$ANTHROPIC_AUTH_TOKEN$OPENAI_API_KEY$CODEX_API_KEY" || exit 21\nexit 22';
  const f = fixture(t, { claude: body, codex: body });
  const overrides = { OPENAI_API_KEY: 'test', ANTHROPIC_API_KEY: 'test', ANTHROPIC_AUTH_TOKEN: 'test', CODEX_API_KEY: 'test' };
  for (const client of ['codex', 'claude']) {
    assert.equal(f.run([client, 'path with spaces', '*'], overrides, 'with-subscription-cli.sh').status, 22);
  }
  const absent = fixture(t, { claude: null });
  assert.equal(absent.run(['claude'], {}, 'with-subscription-cli.sh').status, 127);
  assert.equal(f.run(['--quiet'], { CODEX_API_KEY: 'test' }).stdout, 'false\n');
  assert.equal(f.run(['--typo']).status, 2);
});

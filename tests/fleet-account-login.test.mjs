import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'fleet login '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const tools = join(home, '.local/bin');
  const lib = join(home, 'ai/tools/claw-router/lib');
  for (const path of [tools, lib]) mkdirSync(path, { recursive: true });
  const command = join(tools, 'fleet-account-login');
  symlinkSync(join(import.meta.dirname, '../bin/fleet-account-login.sh'), command);
  writeFileSync(
    join(lib, 'common.sh'),
    `
cr_account_dir() { printf '%s/%s' "$HOME" "$1"; }
cr_link_shared_paths() { mkdir -p "$1"; }
cr_config_update() { printf '%s' "$*" > "$HOME/enabled"; }
`,
  );
  writeFileSync(
    join(tools, 'claude'),
    `#!/bin/bash
printf '%s:%s\\n' "$2" "$CLAUDE_CONFIG_DIR" >> "$HOME/calls"
if env | grep -q '=override$'; then exit 13; fi
case "$2" in
  login) exit "$LOGIN" ;;
  status) printf '%s' "$REPORT"; exit "$STATUS" ;;
  *) exit 14 ;;
esac
`,
    { mode: 0o755 },
  );
  const run = (args, env = {}) => {
    const result = spawnSync('/bin/bash', [command, ...args], {
      encoding: 'utf8',
      timeout: 5000,
      env: {
        HOME: home,
        PATH: process.env.PATH,
        LOGIN: '0',
        STATUS: '0',
        REPORT: '{"loggedIn":true,"authMethod":"claude.ai","email":"PRIVATE_ACCOUNT"}',
        ...env,
      },
    });
    assert.ifError(result.error);
    assert.doesNotMatch(result.stdout + result.stderr, /PRIVATE_ACCOUNT/);
    return result.status;
  };
  return { home, run };
}

test('isolates both commands in the selected slot', (t) => {
  const { run, home } = fixture(t);
  const overrides = Object.fromEntries(
    [
      'ANTHROPIC_API_KEY',
      'ANTHROPIC_AUTH_TOKEN',
      'ANTHROPIC_BASE_URL',
      'CLAUDE_CODE_OAUTH_TOKEN',
      'OPENAI_API_KEY',
      'CODEX_API_KEY',
      'CLAUDE_CODE_USE_BEDROCK',
      'CLAUDE_CODE_USE_VERTEX',
      'CLAUDE_CODE_USE_FOUNDRY',
    ].map((key) => [key, 'override']),
  );
  assert.equal(run(['claude-2'], overrides), 0);
  assert.equal(
    readFileSync(join(home, 'calls'), 'utf8'),
    `login:${home}/claude-2\nstatus:${home}/claude-2\n`,
  );
  assert.match(readFileSync(join(home, 'enabled'), 'utf8'), /--arg n claude-2$/);
});

test('rejects invalid arguments before login', (t) => {
  const { run, home } = fixture(t);
  for (const args of [[], ['claude-4'], ['claude-1', 'extra']]) assert.equal(run(args), 2);
  assert.ok(!existsSync(join(home, 'calls')));
});

test('does not enable routing for failed or inconsistent status', (t) => {
  const { run, home } = fixture(t);
  const valid = { loggedIn: true, authMethod: 'claude.ai' };
  for (const env of [
    { LOGIN: '1' },
    { STATUS: '1' },
    ...[
      { ...valid, loggedIn: false },
      { ...valid, authMethod: 'api_key' },
      { ...valid, configDirectory: '/unrelated' },
    ].map((report) => ({ REPORT: JSON.stringify(report) })),
    { REPORT: 'PRIVATE_ACCOUNT' },
    { REPORT: '' },
    { REPORT: '{} ' + JSON.stringify(valid) },
  ]) {
    assert.notEqual(run(['claude-1'], env), 0);
    assert.ok(!existsSync(join(home, 'enabled')));
  }
  assert.equal(
    run(['claude-3'], {
      REPORT: JSON.stringify({ ...valid, configDirectory: join(home, 'claude-3') }),
    }),
    0,
  );
});

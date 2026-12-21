import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const launcher = fileURLToPath(new URL('../bin/opencode-deepseek.sh', import.meta.url));

test('the launcher resolves the selected provider and never substitutes credentials', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'opencode-provider-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  writeFileSync(join(directory, 'get-secret'), [
    '#!/bin/sh',
    'printf "broker:%s\\n" "$1" >&2',
    '[ "$1" = "$FIXTURE_PROVIDER" ] || exit 1',
    'printf "%s\\n" fixture-broker-key',
  ].join('\n'), { mode: 0o755 });
  writeFileSync(join(directory, 'opencode'), [
    '#!/bin/sh',
    'if [ "$1" = "--help" ]; then printf "help\\n"; exit 0; fi',
    'if [ "$1" = debug ]; then printf "%s\\n" "${FIXTURE_CONFIG:-}"; exit 0; fi',
    'printf "%s|%s\\n" "${LITELLM_API_KEY:-unset}" "${DEEPSEEK_API_KEY:-unset}"',
    'printf "%s\\n" "$@"',
    'if [ -n "${OPENCODE_CONFIG_CONTENT:-}" ]; then printf "%s\\n" "$OPENCODE_CONFIG_CONTENT"; fi',
  ].join('\n'), { mode: 0o755 });
  const fixtureEnv = { HOME: directory, PATH: [directory, '/usr/bin', '/bin'].join(delimiter) };
  const run = (args: string[], env: Record<string, string> = {}) =>
    spawnSync('/bin/bash', [launcher, ...args], { encoding: 'utf8', env: { ...fixtureEnv, ...env } });

  const gateway = run(['run', '--pure', '-m', 'litellm/deepseek-v4-pro', '--', '--model=deepseek/ignored'], {
    FIXTURE_PROVIDER: 'LITELLM_API_KEY',
  });
  assert.equal(gateway.status, 0);
  assert.equal(gateway.stdout, 'fixture-broker-key|unset\nrun\n--pure\n-m\nlitellm/deepseek-v4-pro\n--\n--model=deepseek/ignored\n');

  const direct = run(['run', '--model=deepseek/deepseek-chat', 'reply OK'], { FIXTURE_PROVIDER: 'DEEPSEEK_API_KEY' });
  assert.equal(direct.status, 0);
  assert.match(direct.stdout, /^unset\|fixture-broker-key\n/);

  const configuredDirect = run(['run', 'reply OK'], {
    FIXTURE_PROVIDER: 'DEEPSEEK_API_KEY',
    FIXTURE_CONFIG: '{"model":"deepseek/deepseek-chat"}',
  });
  assert.equal(configuredDirect.status, 0);
  assert.equal(configuredDirect.stdout, 'unset|fixture-broker-key\nrun\nreply OK\n');

  const catalog = run(['models', 'deepseek'], { FIXTURE_PROVIDER: 'DEEPSEEK_API_KEY' });
  assert.equal(catalog.status, 0);
  assert.match(catalog.stdout, /^unset\|fixture-broker-key\n/);

  const wrongGatewayCredential = run(['run', '-m', 'litellm/deepseek-v4-pro'], { DEEPSEEK_API_KEY: 'fixture-direct-key' });
  assert.equal(wrongGatewayCredential.status, 4);
  assert.equal(wrongGatewayCredential.stdout, '');
  assert.match(wrongGatewayCredential.stderr, /LITELLM_API_KEY unavailable/);

  const wrongDirectCredential = run(['run', '--model=deepseek/deepseek-chat'], { LITELLM_API_KEY: 'fixture-gateway-key' });
  assert.equal(wrongDirectCredential.status, 4);
  assert.equal(wrongDirectCredential.stdout, '');
  assert.match(wrongDirectCredential.stderr, /DEEPSEEK_API_KEY unavailable/);

  const existingConfig = run(['run', '-m', 'litellm/deepseek-flash'], {
    LITELLM_API_KEY: 'fixture',
    EMDASH_RTK_ENABLE: '1',
    OPENCODE_CONFIG_CONTENT: '{"permission":{"bash":"deny"}}',
  });
  assert.equal(existingConfig.status, 0);
  assert.match(existingConfig.stdout, /"permission":\{"bash":"deny"\}/);
  assert.match(existingConfig.stderr, /RTK presentation unavailable/);

  const contextPlugin = join(directory, 'staged-context.mjs');
  writeFileSync(contextPlugin, 'export {};');
  writeFileSync(join(directory, 'rtk'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  const composedEnv = {
    LITELLM_API_KEY: 'fixture',
    EMDASH_RTK_ENABLE: '1',
    EMDASH_RTK_STORE: join(directory, 'store'),
    EMDASH_CONTEXT_OPENCODE_PLUGIN: contextPlugin,
    EMDASH_OPENCODE_GRAPH_CONFIG: JSON.stringify({ mcp: { checkpoint_graph: { type: 'local' } } }),
  };
  const composed = run(['run', '-m', 'litellm/deepseek-flash'], composedEnv);
  assert.equal(composed.status, 0, composed.stderr);
  const overlay = JSON.parse(composed.stdout.trim().split('\n').at(-1)!);
  assert.equal(overlay.mcp.checkpoint_graph.type, 'local');
  const plugins = overlay.plugin;
  assert.deepEqual(plugins.map((url: string) => url.split('/').at(-1)), ['rtk-opencode.mjs', 'context-opencode.mjs']);

  const existingPlugin = run(['run', '-m', 'litellm/pro'], {
    ...composedEnv, EMDASH_OPENCODE_GRAPH_CONFIG: '{"plugin":["existing"]}',
  });
  assert.equal(existingPlugin.status, 0);
  assert.equal(JSON.parse(existingPlugin.stdout.trim().split('\n').at(-1)!).plugin[0], 'existing');

  const pure = run(['run', '--pure', '-m', 'litellm/deepseek-flash'], composedEnv);
  assert.equal(pure.status, 0);
  assert.match(pure.stderr, /pure mode disables RTK presentation; using raw output/);
  assert.deepEqual(JSON.parse(pure.stdout.trim().split('\n').at(-1)!), {
    mcp: { checkpoint_graph: { type: 'local' } },
  });

  const promptFlag = run(['run', '-m', 'litellm/deepseek-flash', '--', '--pure'], composedEnv);
  assert.equal(promptFlag.status, 0);
  assert.doesNotMatch(promptFlag.stderr, /pure mode disables RTK/);
  assert.match(promptFlag.stdout, /rtk-opencode\.mjs/);

  const disabled = run(['run', '-m', 'litellm/deepseek-flash'], { ...composedEnv, RTK_DISABLED: '1' });
  assert.equal(disabled.status, 0, disabled.stderr);
  assert.match(disabled.stdout, /context-opencode/);
  assert.doesNotMatch(disabled.stdout, /rtk-opencode/);
  assert.match(disabled.stdout, /checkpoint_graph/);

  const missingStore = run(['run', '-m', 'litellm/deepseek-flash'], { ...composedEnv, EMDASH_RTK_STORE: '' });
  assert.equal(missingStore.status, 0);
  assert.match(missingStore.stderr, /RTK presentation unavailable/);
  assert.match(missingStore.stdout, /context-opencode/);
  assert.doesNotMatch(missingStore.stdout, /rtk-opencode/);

  const inlineConfig = '{"permission":{"bash":"deny"}}';
  const callerOwned = run(['run', '-m', 'litellm/deepseek-flash'], {
    ...composedEnv, OPENCODE_CONFIG_CONTENT: inlineConfig,
  });
  assert.equal(callerOwned.status, 0);
  assert.equal(callerOwned.stdout.trim().split('\n').at(-1), inlineConfig);

  const help = run(['--help']);
  assert.equal(help.status, 0);
  assert.equal(help.stdout, 'help\n');
});

function isolated(t: test.TestContext) {
  const home = mkdtempSync(join(tmpdir(), 'opencode fixture '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const script = (name: string, body: string) =>
    writeFileSync(join(home, name), '#!/bin/sh\n' + body + '\n', { mode: 0o755 });
  script('get-secret', 'printf "private-marker"; exit 17');
  script('opencode', [
    'test -z "$OPENAI_API_KEY$ANTHROPIC_API_KEY$ANTHROPIC_AUTH_TOKEN$CODEX_API_KEY" || exit 41',
    'if [ "$1" = debug ]; then',
    '  test -z "$LITELLM_API_KEY$DEEPSEEK_API_KEY" || exit 42',
    '  printf "%s" "$CONFIG"; exit 0',
    'fi',
    'printf "%s|%s" "${LITELLM_API_KEY:+gateway}" "${DEEPSEEK_API_KEY:+direct}"',
    'exit "${STATUS:-0}"',
  ].join('\n'));
  const run = (args: string[], overrides: Record<string, string> = {}) =>
    spawnSync('/bin/bash', [launcher, ...args], {
      encoding: 'utf8', cwd: home, timeout: 10000,
      env: { HOME: home, PATH: [home, '/usr/bin', '/bin'].join(delimiter), ...overrides },
    });
  return { home, run };
}

test('provider secrets stay out of probes, diagnostics and other routes', (t) => {
  const { run, home } = isolated(t);
  const env = {
    OPENAI_API_KEY: 'fixture', ANTHROPIC_API_KEY: 'fixture', CODEX_API_KEY: 'fixture',
    ANTHROPIC_AUTH_TOKEN: 'fixture', LITELLM_API_KEY: 'fixture', DEEPSEEK_API_KEY: 'fixture',
  };
  writeFileSync(join(home, 'json.py'), 'raise RuntimeError("wrong import")');
  assert.equal(run(['--help'], env).stdout, '|');
  assert.equal(run(['run'], { ...env, CONFIG: '{"model":"deepseek/chat"}' }).stdout, '|direct');
  assert.equal(run(['models', 'litellm'], { ...env, CONFIG: '{"model":"deepseek/chat"}' }).stdout, 'gateway|');
  assert.equal(run(['models', '--pure', '--log-level', 'WARN', 'deepseek'], env).stdout, '|direct');
  const child = run(['run', '-m', 'litellm/pro'], { ...env, STATUS: '23' });
  assert.equal(child.stdout, 'gateway|');
  assert.equal(child.status, 23);
});

test('failed broker and malformed credentials cannot launch a child', (t) => {
  const { run } = isolated(t);
  for (const key of ['', '   ', 'first\nsecond']) {
    const result = run(['run', '-m', 'deepseek/chat'], { DEEPSEEK_API_KEY: key });
    assert.equal(result.status, 4);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /private-marker|first|second/);
  }
});

test('ambiguous model selection fails before credential lookup', (t) => {
  const { run } = isolated(t);
  for (const args of [['run'], ['run', '-m'], ['run', '--model='], ['run', '-m', 'litellm/'],
    ['run', '-m', 'deepseek/chat', '--model=litellm/pro'], ['models', 'other'], ['models', '--pure', 'other']]) {
    const result = run(args, { CONFIG: '{"model":"other/private-marker"}', LITELLM_API_KEY: 'fixture' });
    assert.equal(result.status, 2, args.join(' '));
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /private-marker/);
  }
});

test('private native DeepSeek auth suppresses injection only on the direct route', (t) => {
  const { run, home } = isolated(t);
  const data = join(home, 'profile');
  mkdirSync(join(data, 'opencode'), { recursive: true });
  writeFileSync(join(data, 'opencode/auth.json'), '{"deepseek":{"type":"api","key":"private-marker"}}', { mode: 0o600 });
  const env = { XDG_DATA_HOME: data, LITELLM_API_KEY: 'fixture', DEEPSEEK_API_KEY: 'fixture' };
  const direct = run(['run', '--model=deepseek/chat'], env);
  assert.equal(direct.status, 0);
  assert.equal(direct.stdout, '|');
  assert.doesNotMatch(direct.stderr, /private-marker/);
  assert.equal(run(['run', '--model=litellm/pro'], env).stdout, 'gateway|');
  chmodSync(join(data, 'opencode/auth.json'), 0o644);
  assert.equal(run(['run', '--model=deepseek/chat'], env).stdout, '|direct');
  assert.equal(run(['run', '--model=deepseek/chat'], { XDG_DATA_HOME: data }).status, 4);
});

test('broker timeout cannot launch with partial output', (t) => {
  const { home, run } = isolated(t);
  writeFileSync(join(home, 'get-secret'), '#!/bin/sh\nprintf private-marker\nexec sleep 4\n');
  const result = run(['run', '-m', 'litellm/pro']);
  assert.equal(result.status, 4);
  assert.equal(result.stdout, '');
  assert.doesNotMatch(result.stderr, /private-marker/);
});

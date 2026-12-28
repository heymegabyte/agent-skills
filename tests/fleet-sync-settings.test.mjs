import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'sync settings '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  function put(name, data = '') {
    const path = join(home, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, data);
    return path;
  }
  const main = 'bin/fleet-cr-sync.ts';
  for (const file of [main, 'bin/cli-entrypoint.ts', 'bin/lib/telemetry-privacy.ts',
    'bin/lib/sovereign-8-pillar-agent-telemetry.ts']) {
    copyFileSync(join(import.meta.dirname, '..', file), put('.agentskills/' + file));
  }
  const env = { HOME: home, PATH: join(home, 'commands') };
  const run = (status = 0, ...args) => {
    const result = spawnSync(process.execPath, [join(home, '.agentskills', main), ...args], {
      cwd: home, env, encoding: 'utf8', timeout: 10000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stdout + result.stderr);
    assert.doesNotMatch(result.stdout + result.stderr, /private-marker/);
    const report = JSON.parse(result.stdout);
    assert.equal(report.ok, status === 0);
    return report;
  };
  return { home, env, put, run };
}

test('sync fills absent defaults without replacing model, workspace or budget choices', t => {
  const { run, put } = fixture(t);
  const defaults = { model: 'custom/primary', bootstrapMaxChars: 81000 };
  const entries = {
    main: { cwd: '/operator/main' },
    architect: { model: { primary: 'custom/design', fallbacks: [] }, cwd: '/work/architecture' },
    appsec: { model: 'custom/security' },
    growth: { model: 'custom/growth' },
    router: { model: 'custom/router' },
  };
  const path = put('.openclaw/openclaw.json', JSON.stringify({
    agents: { defaults, entries: { ...entries, fullstack: {}, support: {}, ceo: {} } },
  }));
  const original = readFileSync(path);
  const preview = run(0, '--dry-run');
  assert.deepEqual(readFileSync(path), original);
  assert.equal(run().changes, preview.changes);
  const { agents } = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(agents.defaults.model, defaults.model);
  assert.equal(agents.defaults.bootstrapMaxChars, defaults.bootstrapMaxChars);
  for (const [id, settings] of Object.entries(entries)) assert.deepEqual(agents.entries[id], settings);
  assert.equal(agents.entries.support.model.primary, 'fleet-cli/deepseek-v4-pro');
  assert.equal(agents.entries.ceo.model.primary, 'fleet-cli/claude-1');
  assert.ok(agents.entries.fullstack.cwd.endsWith('/ai/workspace'));
  assert.equal(run().changes, 0);
});

test('invalid UTF-8 inside otherwise valid settings survives preview and apply unchanged', t => {
  const { run, put } = fixture(t);
  const bytes = Buffer.concat([Buffer.from('{"note":"private-marker'), Buffer.from([255]), Buffer.from('"}')]);
  const paths = ['.claude/settings.json', '.gemini/settings.json'].map(name => put(name, bytes));
  for (const args of [['--dry-run'], []]) {
    const report = run(1, ...args);
    assert.ok(report.failures.includes('claude-settings'));
    assert.ok(report.failures.includes('gemini-settings'));
    for (const path of paths) assert.deepEqual(readFileSync(path), bytes);
  }
});

test('invalid map and list fields fail without coercing or discarding their contents', t => {
  for (const [name, input] of [
    ['.claw-router/config.json', { providers: ['private-marker'] }],
    ['.claw-router/config.json', { accounts: ['private-marker'] }],
    ['.claw-router/circuit-breaker.json', { accounts: [{ cooldownUntilMs: 1 }] }],
    ['.openclaw/openclaw.json', { plugins: { load: { paths: 'private-marker' } } }],
    ['.openclaw/openclaw.json', { plugins: { entries: { voicekit: ['private-marker'] } } }],
    ['.openclaw/openclaw.json', { mcp: { servers: 'private-marker' } }],
    ['.openclaw/openclaw.json', { agents: { entries: ['private-marker'] } }],
  ]) {
    const { run, put } = fixture(t);
    const before = JSON.stringify(input);
    const path = put(name, before);
    run(1);
    assert.equal(readFileSync(path, 'utf8'), before);
  }
});

test('generated provider lookups skip searchable directories without running a CLI', t => {
  const { home, env, put, run } = fixture(t);
  const tools = '.local/share/claw-router';
  put(tools + '/cr');
  mkdirSync(join(home, '.local/bin/agy'), { recursive: true });
  mkdirSync(join(home, 'ai/repos/agent-skills/bin/opencode-deepseek.sh'), { recursive: true });
  const expected = [put('commands/agy', 'exit 99'), put('.agentskills/bin/opencode-deepseek.sh', 'exit 99')];
  for (const path of expected) chmodSync(path, 0o700);
  run();
  for (const [index, name] of ['gemini', 'opencode'].entries()) {
    const adapter = join(home, tools, 'providers', name + '.sh');
    const result = spawnSync('/bin/bash', ['-c', 'source "$1"; cr_find_' + name, 'fixture', adapter], {
      cwd: home, env, encoding: 'utf8', timeout: 5000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, expected[index]);
  }
  assert.equal(run().changes, 0);
});

test('agent-specific and inherited workspace selection survive missing cwd fields', t => {
  for (const defaults of [{ cwd: '/operator' }, { workspace: '/workspace' }, { sandbox: { mode: 'all' } }]) {
    const { put, run } = fixture(t);
    const entries = { main: { workspace: '/local/main' }, fullstack: {} };
    const path = put('.openclaw/openclaw.json', JSON.stringify({ agents: { defaults, entries } }));
    run();
    const settings = JSON.parse(readFileSync(path, 'utf8'));
    assert.deepEqual(settings.agents.entries, entries);
  }
});

test('offline refresh requires explicit ownership and reports every outcome', t => {
  const { run, put, home } = fixture(t);
  const cli = put('commands/openclaw', '#!/bin/sh\nprintf "%s" "$*" >> "$HOME/calls"\n');
  chmodSync(cli, 0o700);
  const calls = put('calls');
  assert.equal(run().registryRefresh, 'not-configured');
  assert.equal(run(1, '--refresh-offline').registryRefresh, 'not-configured');
  const settings = put('.openclaw/openclaw.json', '{}');
  assert.equal(run(0, '--dry-run').registryRefresh, 'preview');
  assert.equal(run().registryRefresh, 'requires-offline-opt-in');
  assert.equal(readFileSync(calls, 'utf8'), '');
  assert.equal(run(0, '--refresh-offline').registryRefresh, 'refreshed');
  assert.equal(readFileSync(calls, 'utf8'), 'plugins registry --refresh');
  writeFileSync(cli, '#!/bin/sh\nexit 9\n');
  assert.equal(run(1, '--refresh-offline').registryRefresh, 'failed');
  writeFileSync(settings, 'private-marker');
  assert.equal(run(1, '--refresh-offline').registryRefresh, 'sync-failed');
  assert.equal(readFileSync(join(home, '.openclaw/openclaw.json'), 'utf8'), 'private-marker');
});

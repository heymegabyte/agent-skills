import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const source = 'bin/fleet-cr-sync.ts';
test('sync leaves independent jobs, trust decisions and reported health alone', () => {
  assert.doesNotMatch(
    readFileSync(source, 'utf8'),
    /UPDATE tool_connections|DELETE FROM|sqlite-healer|cron.*jobs\.json|trust_level =|oc\.permission =|repoConvergerScript|unlinkSync/,
  );
});

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'sync-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const root = join(home, '.agentskills');
  const put = (name, value = '') => {
    const path = join(home, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, value);
    return path;
  };
  for (const file of [
    source,
    'bin/cli-entrypoint.ts',
    'bin/lib/sovereign-8-pillar-agent-telemetry.ts',
    'bin/lib/telemetry-privacy.ts',
    'control-plane/fleet-control.ts',
  ]) {
    copyFileSync(file, put('.agentskills/' + file));
  }
  symlinkSync(join(process.cwd(), 'node_modules'), join(root, 'node_modules'));
  const cli = join(root, source);
  const run = (...args) =>
    spawnSync(process.execPath, args, {
      cwd: root,
      encoding: 'utf8',
      timeout: 10000,
      env: { HOME: home, PATH: dirname(process.execPath) },
    });
  const marker = put(
    '.openclaw/workspaces/demo/AGENTS.md',
    '## Emdash On-Demand Skill, Rule & MCP Server Routing Protocol\n'.repeat(2) + 'owner\n',
  );
  const backup = put('.openclaw/openclaw.json.bak.1', 'recovery');
  const config = put('.claude/settings.json', '{}');
  return { home, root, put, cli, run, marker, backup, config };
}

test('import, help, preview and invalid arguments are read-only', (t) => {
  const { root, cli, run, marker, backup, config } = fixture(t);
  const wrapper = join(root, 'control-plane/fleet-control.ts');
  for (const args of [
    ['--input-type=module', '-e', 'import "./bin/fleet-cr-sync.ts"'],
    [cli, '--help'],
    [cli, '--dry-run'],
    [wrapper, 'sync', '--dry-run'],
    [cli, '--typo'],
    [wrapper, 'sync', '--typo'],
  ]) {
    const result = run(...args);
    assert.equal(result.status, args.at(-1) === '--typo' ? 2 : 0, result.stderr);
    if (args.at(-1) === '--dry-run') {
      const report = JSON.parse(result.stdout);
      assert.equal(report.dryRun, true);
      assert.ok(report.changes > 0);
      assert.equal(report.changesByStage.workspaces, 3);
      assert.equal(
        report.changes,
        Object.values(report.changesByStage).reduce((a, b) => a + b, 0),
      );
    }
    assert.equal(readFileSync(config, 'utf8'), '{}');
    assert.ok(existsSync(backup));
    assert.equal(existsSync(join(dirname(marker), 'TOOLS.md')), false);
  }
});

test('apply creates missing defaults once and retains local work', (t) => {
  const { root, cli, run, marker, backup, put, home } = fixture(t);
  const dir = dirname(marker);
  const tools = put('.openclaw/workspaces/demo/TOOLS.md', 'owner');
  const external = put('outside/SOUL.md', 'unchanged');
  symlinkSync(join(home, 'outside'), join(dirname(dir), 'linked'));
  put('.agentskills/01-existing/SKILL.md');
  put('.agentskills/02-missing/SKILL.md');
  put('.agentskills/03-local/SKILL.md');
  put('.agentskills/SKILL.md');
  const local = put('.agentskills/skills/existing', 'keep');
  const link = join(root, 'skills/local');
  symlinkSync('../custom', link);
  const files = [
    tools,
    marker,
    backup,
    external,
    local,
    put('.claw-router/config.json.abc123', 'busy'),
    put('.openclaw/cron/jobs.json', '{"jobs":[{"name":"heartbeat:test","enabled":true}]}'),
  ];
  const before = files.map((p) => readFileSync(p, 'utf8'));
  for (let pass = 0; pass < 2; pass++) {
    const result = run(cli);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.ok, true);
    assert.equal(report.changes === 0, pass === 1);
    assert.deepEqual(
      files.map((p) => readFileSync(p, 'utf8')),
      before,
    );
    assert.equal(readlinkSync(link), '../custom');
    assert.equal(readlinkSync(join(root, 'skills/missing')), '../02-missing');
    assert.equal(readlinkSync(join(root, 'skills/emdash-skills')), '..');
    assert.ok(existsSync(join(dir, 'HEARTBEAT.md')));
    assert.ok(existsSync(join(dir, 'SOUL.md')));
    assert.equal(existsSync(join(home, 'outside/TOOLS.md')), false);
  }
});

test('malformed settings fail visibly without exposing input', (t) => {
  const { root, run, config } = fixture(t);
  writeFileSync(config, 'invalid-private-marker');
  const result = run(join(root, 'control-plane/fleet-control.ts'), 'sync');
  assert.equal(result.status, 1, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /invalid-private-marker/);
  assert.equal(JSON.parse(result.stdout).ok, false);
  assert.equal(readFileSync(config, 'utf8'), 'invalid-private-marker');
});

test('partial TOML, commented JSONC and provider observations survive repeat sync', (t) => {
  const { put, run, cli } = fixture(t);
  const toml = put(
    '.codex/config.toml',
    '[profiles."frontier"]\nmodel = "custom"\n[mcp_servers.cloudflare-api]\nurl = "https://mcp.cloudflare.com/mcp"\n',
  );
  const jsonc = put(
    '.config/opencode/opencode.jsonc',
    '{\n // operator\n "permission": {"edit":"ask"}, "mcp": {"voicekit-mcp":{"enabled":false}},\n}',
  );
  const account = {
    name: 'gemini-primary',
    usagePct: 73,
    usage: { checkedAt: 8, windows: [{ used: 73, resets: '2024-01-01T00:00:00Z' }] },
  };
  const providers = { codex: { rotation: { cursor: 3 } } };
  const router = put(
    '.claw-router/config.json',
    JSON.stringify({ accounts: [account], providers }),
  );
  const first = run(cli);
  assert.equal(first.status, 0, first.stdout);
  assert.ok(readFileSync(jsonc, 'utf8').includes('// operator'));
  assert.ok(readFileSync(jsonc, 'utf8').includes('paperclip-control-plane-mcp'));
  assert.ok(readFileSync(jsonc, 'utf8').includes('"enabled":false'));
  const profiles = readFileSync(toml, 'utf8');
  assert.equal(profiles.match(/frontier/g).length, 1);
  assert.match(profiles, /profiles.deepseek/);
  assert.match(profiles, /url = "https/);
  const data = JSON.parse(readFileSync(router, 'utf8'));
  assert.deepEqual(data.accounts[0].usage, account.usage);
  assert.deepEqual(data.providers.codex, providers.codex);
  const second = run(cli);
  assert.equal(second.status, 0, second.stdout);
  assert.equal(JSON.parse(second.stdout).changes, 0);
});

test('invalid TOML and JSONC are kept byte for byte', (t) => {
  const { put, run, cli } = fixture(t);
  const paths = ['.codex/config.toml', '.config/opencode/opencode.jsonc'].map((name) =>
    put(name, '[unclosed private-marker'),
  );
  const result = run(cli);
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout + result.stderr, /private-marker/);
  for (const path of paths) assert.equal(readFileSync(path, 'utf8'), '[unclosed private-marker');
});

test('user preferences override provider defaults', (t) => {
  const { config, put, run, cli } = fixture(t);
  writeFileSync(config, JSON.stringify({ theme: 'light', env: { MCP_TIMEOUT: '17' } }));
  const custom = { command: 'local' };
  const gem = put(
    '.gemini/settings.json',
    JSON.stringify({ mcpServers: { 'voicekit-mcp': custom } }),
  );
  assert.equal(run(cli).status, 0);
  const claude = JSON.parse(readFileSync(config, 'utf8'));
  assert.equal(claude.theme, 'light');
  assert.equal(claude.env.MCP_TIMEOUT, '17');
  assert.deepEqual(JSON.parse(readFileSync(gem, 'utf8')).mcpServers['voicekit-mcp'], custom);
});

test('OpenClaw keeps operator choices and supports providers with no models yet', (t) => {
  const { put, run, cli } = fixture(t);
  const initial = {
    models: { providers: { 'fleet-cli': {} } },
    commands: { ownerAllowFrom: ['owner'] },
    gateway: { publicOrigin: 'https://example.org' },
    plugins: { allow: ['custom'], entries: { github: { enabled: false } } },
    mcp: { servers: { 'voicekit-mcp': { command: 'custom' } } },
    talk: { mode: 'custom' },
    skills: { load: { extraDirs: ['extra'] } },
    memory: { search: { rememberAcrossConversations: false } },
  };
  const path = put('.openclaw/openclaw.json', JSON.stringify(initial));
  const result = run(cli);
  assert.equal(result.status, 0, result.stdout);
  const config = JSON.parse(readFileSync(path, 'utf8'));
  for (const key of ['commands', 'gateway', 'talk', 'memory'])
    assert.deepEqual(config[key], initial[key]);
  assert.deepEqual(config.plugins.allow, ['custom']);
  assert.equal(config.plugins.entries.github.enabled, false);
  assert.equal(config.mcp.servers['voicekit-mcp'].command, 'custom');
  assert.ok(config.skills.load.extraDirs.includes('extra'));
  assert.ok(config.models.providers['fleet-cli'].models.length);
  assert.equal(JSON.parse(run(cli).stdout).changes, 0);
});

test('actual plugin generation matches the capture and the second sync leaves it unchanged', (t) => {
  const { cli, put, run, root } = fixture(t);
  const base = 'control-plane/openclaw-fleet/cli';
  put('.agentskills/' + base + '.ts', readFileSync(base + '.ts'));
  const expected = readFileSync(base + '.mjs');
  for (let pass = 0; pass < 2; pass++) {
    const result = run(cli);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(readFileSync(join(root, base + '.mjs')).equals(expected));
    if (pass) assert.equal(JSON.parse(result.stdout).changesByStage.plugin ?? 0, 0);
  }
});

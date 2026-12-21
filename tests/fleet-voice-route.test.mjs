import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { runFleet55RepoMultiAxisConvergence } from '../bin/fleet-55-repo-multi-axis-converger.ts';
import { evaluateVoiceKitCreditRunway } from '../bin/lib/sovereign-8-pillar-agent-telemetry.ts';

const chain = ['voicekit', 'piper-local'];
const legacy = ['voicekit', 'melotts-workers-ai', 'piper-local'];
const text = path => readFileSync(path, 'utf8');

function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(), 'voice-fleet-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('voice telemetry reports configured order without certifying credit or local access', () => {
  const estimate = evaluateVoiceKitCreditRunway();
  assert.deepEqual(estimate.providerChain, chain);
  assert.equal(estimate.balanceVerified, false);
  assert.equal(estimate.remainingUsd, null);
  assert.equal(estimate.elevenlabsEnabled, false);
});

test('new fleet artifacts and migrated voice copy require local verification', async t => {
  const reposRoot = temporary(t);
  const repo = join(reposRoot, 'example.test');
  const brick = join(reposRoot, 'bricklabor.com');
  mkdirSync(repo);
  mkdirSync(brick);
  writeFileSync(join(brick, 'AGENTS.md'), '**Voice storytelling:** former policy\n');
  const report = await runFleet55RepoMultiAxisConvergence({ reposRoot });
  assert.equal(report.ok, true);
  const manifest = JSON.parse(text(join(repo, 'theme.tools.json')));
  assert.deepEqual(manifest.voiceAndMediaEngine.fallbackChain, chain);
  const adapter = text(join(repo, 'src/theme-tools-thin-shell.ts'));
  assert.deepEqual(JSON.parse(adapter.match(/fallbackChain: (\[.*\])/)[1]), chain);
  for (const path of [
    join(repo, 'AGENTS.md'), join(repo, 'public/llms.txt'), join(brick, 'AGENTS.md'),
    join(repo, 'openspec/changes/streamline-theme-tools-28-library-adoption/proposal.md'),
  ]) {
    assert.doesNotMatch(text(path), /melotts/i);
    assert.match(text(path), /VoiceKit/);
    assert.match(text(path), /verif\w*[^.]*Piper|Piper[^.]*verif/i);
  }
});

test('isolated sync migrates only generated voice defaults and preserves disabled settings', t => {
  const home = temporary(t);
  const root = join(home, '.agentskills');
  for (const file of ['bin/fleet-cr-sync.ts', 'bin/cli-entrypoint.ts',
    'bin/lib/sovereign-8-pillar-agent-telemetry.ts', 'bin/lib/telemetry-privacy.ts']) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    copyFileSync(join(import.meta.dirname, '..', file), join(root, file));
  }
  symlinkSync(join(import.meta.dirname, '../node_modules'), join(root, 'node_modules'));
  const config = join(home, '.openclaw/openclaw.json');
  mkdirSync(dirname(config));
  const run = (...args) => {
    const result = spawnSync(process.execPath, [join(root, 'bin/fleet-cr-sync.ts'), ...args], {
      env: { HOME: home, PATH: root }, cwd: root, timeout: 10000, encoding: 'utf8',
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return JSON.parse(text(config)).plugins.entries.voicekit;
  };
  writeFileSync(config, '{}');
  assert.deepEqual(run().config.fallbackChain, chain);
  for (const initial of [legacy, ['piper-local', 'voicekit'], ['voicekit']]) {
    const voicekit = { enabled: false, config: { fallbackChain: initial, defaultVoiceHostA: 'custom' } };
    const before = JSON.stringify({ plugins: { entries: { voicekit } } });
    writeFileSync(config, before);
    run('--dry-run');
    assert.equal(text(config), before);
    const expected = { enabled: false, config: { ...voicekit.config, fallbackChain: initial === legacy ? chain : initial } };
    assert.deepEqual(run(), expected);
    assert.deepEqual(run(), expected);
  }
});

test('schema upgrades remove the former generated order without resetting custom voice fields', async t => {
  const reposRoot = temporary(t);
  const repo = join(reposRoot, 'old.test');
  mkdirSync(repo);
  const manifest = join(repo, 'theme.tools.json');
  const voiceAndMediaEngine = { fallbackChain: legacy, voice: 'custom' };
  writeFileSync(manifest, JSON.stringify({ schemaVersion: 1, voiceAndMediaEngine }));
  assert.equal((await runFleet55RepoMultiAxisConvergence({ reposRoot })).ok, true);
  assert.deepEqual(JSON.parse(text(manifest)).voiceAndMediaEngine, { ...voiceAndMediaEngine, fallbackChain: chain });
});

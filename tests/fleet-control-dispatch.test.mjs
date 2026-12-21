import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  truncateSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'fleet-control '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const root = join(home, 'checkout'),
    installed = join(home, '.agentskills'),
    logs = join(installed, 'logs');
  for (const dir of [
    logs,
    join(installed, 'bin'),
    join(root, 'control-plane'),
    join(root, 'bin/lib'),
  ])
    mkdirSync(dir, { recursive: true });
  for (const file of [
    'control-plane/fleet-control.ts',
    'control-plane/rtk-telemetry-journal.mjs',
    'bin/lib/sovereign-8-pillar-agent-telemetry.ts',
    'bin/lib/telemetry-privacy.ts',
  ]) {
    copyFileSync(new URL('../' + file, import.meta.url), join(root, file));
  }
  const marker = join(home, 'invoked');
  writeFileSync(
    join(root, 'control-plane/wiki-sync.ts'),
    `import {writeFileSync} from 'node:fs';export async function syncWiki(){writeFileSync(process.env.MARKER,'called');return 'fixture'}`,
  );
  const adapter = `process.stdout.write(JSON.stringify(process.argv.slice(2)));process.exitCode=7;`;
  writeFileSync(join(installed, 'bin/cloudflare-free-tier-hardener.ts'), adapter);
  writeFileSync(join(root, 'bin/fleet-cr-sync.ts'), adapter);
  const run = (...args) => {
    const result = spawnSync(
      process.execPath,
      [join(root, 'control-plane/fleet-control.ts'), ...args],
      {
        cwd: home,
        env: { HOME: home, PATH: home, MARKER: marker },
        encoding: 'utf8',
        timeout: 8000,
      },
    );
    assert.ifError(result.error);
    assert.doesNotMatch(result.stdout + result.stderr, /PRIVATE_MARKER/);
    return result;
  };
  return { home, logs, installed, marker, run };
}

test('unsupported requests fail before dispatch and help remains read-only', (t) => {
  const { run, marker, installed } = fixture(t);
  for (const args of [
    ['wiki-sync', '--dry-run'],
    ['telemetry-status', '--apply'],
    ['health', 'unexpected'],
    ['wiki-snyc'],
    ['usage', 'extra'],
  ]) {
    const result = run(...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /usage/i);
    assert.equal(existsSync(marker), false);
  }
  for (const cmd of ['usage', '--help', '-h']) {
    const result = run(cmd);
    assert.equal(result.status, 0);
    const info = JSON.parse(result.stdout);
    assert.equal(info.skillsRoot, installed);
    assert.match(info.usage, /health/);
  }
  assert.equal(run('wiki-sync').status, 0);
  assert.equal(existsSync(marker), true);
});

test('delegated tools preserve arguments and exact child status', (t) => {
  const { run } = fixture(t);
  for (const cmd of ['sync', 'cloudflare-harden']) {
    const result = run(cmd, '--dry-run', 'tenant with spaces');
    assert.equal(result.status, 7);
    assert.deepEqual(JSON.parse(result.stdout), ['--dry-run', 'tenant with spaces']);
  }
});

test('missing, valid and invalid spools produce distinct local evidence', (t) => {
  const { logs, run } = fixture(t);
  const read = (status) => {
    const result = run('telemetry-status');
    assert.equal(result.status, status, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.ok, status === 0);
    assert.equal(report.liveFleetVerified, false);
    return report;
  };
  assert.equal(read(0).langfuseSpooledTraces, 0);
  const traces = join(logs, 'langfuse-spool.jsonl');
  writeFileSync(join(logs, 'telemetry-8pillar-spool.jsonl'), '{"event":"PRIVATE_MARKER"}\n');
  writeFileSync(traces, '{}\r\n \t\n{"id":1}');
  assert.equal(read(0).langfuseSpooledTraces, 2);
  for (const invalid of [
    'PRIVATE_MARKER',
    '[]',
    'null',
    Buffer.from([123, 34, 128, 34, 58, 49, 125]),
  ]) {
    writeFileSync(traces, invalid);
    const report = read(1);
    assert.equal(report.langfuseSpooledTraces, null);
    assert.equal(report.eightPillarSpooledEvents, 1);
  }
  truncateSync(traces, 16 * 1024 * 1024 + 1);
  assert.equal(read(1).langfuseSpooledTraces, null);
});

test('links and directories are unavailable without reading contents', (t) => {
  const { logs, run, home } = fixture(t);
  const source = join(home, 'private');
  writeFileSync(source, '{"value":"PRIVATE_MARKER"}');
  const spool = join(logs, 'langfuse-spool.jsonl');
  for (const setup of [
    () => symlinkSync(source, spool),
    () => linkSync(source, spool),
    () => mkdirSync(spool),
  ]) {
    setup();
    const result = run('telemetry-status');
    assert.equal(result.status, 1);
    assert.equal(JSON.parse(result.stdout).langfuseSpooledTraces, null);
    rmSync(spool, { recursive: true });
  }
});

test('invalid or linked journals cannot certify status or leak stream labels', (t) => {
  const { logs, run, home } = fixture(t);
  const file = join(logs, 'rtk-telemetry.sqlite');
  const db = new DatabaseSync(file);
  db.exec("CREATE TABLE receipts(stream TEXT); INSERT INTO receipts VALUES ('PRIVATE_MARKER')");
  db.close();
  chmodSync(file, 0o600);
  const check = () => {
    const result = run('telemetry-status');
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stdout);
    assert.equal(report.ok, false);
    assert.deepEqual(report.telemetryJournal, { state: 'unavailable' });
  };
  check();
  const reset = new DatabaseSync(file);
  reset.exec('DELETE FROM receipts');
  reset.close();
  linkSync(file, join(home, 'alias'));
  check();
});

test('linked log directories cannot substitute another installation’s evidence', (t) => {
  const { home, logs, run } = fixture(t);
  const foreign = join(home, 'other-logs');
  mkdirSync(foreign);
  writeFileSync(join(foreign, 'langfuse-spool.jsonl'), '{"trace":"PRIVATE_MARKER"}');
  rmSync(logs, { recursive: true });
  symlinkSync(foreign, logs);
  const result = run('telemetry-status');
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout);
  assert.equal(report.langfuseSpooledTraces, null);
  assert.deepEqual(report.telemetryJournal, { state: 'unavailable' });
});

test('offline contract failures are reflected in status and both evaluation aliases', (t) => {
  const { home, run } = fixture(t);
  writeFileSync(
    join(home, 'checkout/bin/lib/sovereign-8-pillar-agent-telemetry.ts'),
    `
 export const MANDATORY_TELEMETRY_TIMEOUT_MS=2500,CIRCUIT_BREAKER_STRIKE_THRESHOLD=3,CANONICAL_28_THEME_TOOLS_LIBRARIES={};
 export function runTelemetryContractChecks(){return {passed:false,scope:'offline-fixtures',promptfooExecuted:false};}
 export function generateCloudflareFirstPartyTelemetryWorkerSource(){throw Error('unexpected command')}
 export function evaluateVoiceKitCreditRunway(){throw Error('unexpected command')}
 export function buildCloudflareFreeTierSecurityManifest(){throw Error('unexpected command')}
 `,
  );
  for (const cmd of ['telemetry-status', 'telemetry-check', 'promptfoo-eval']) {
    const result = run(cmd);
    assert.equal(result.status, 1, result.stderr);
    const report = JSON.parse(result.stdout);
    if (cmd === 'telemetry-status') assert.equal(report.ok, false);
    const contract = report.contractChecks ?? report;
    assert.equal(contract.passed, false);
    assert.equal(contract.promptfooExecuted, false);
  }
});

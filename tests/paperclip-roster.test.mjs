import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const companyId = '72408921-0094-4ffb-b4f4-f24db9026191';
const agent = {
  id: '48b44790-8e8a-44ca-8989-e871d41b51e5',
  companyId,
  status: 'running',
  name: 'private-marker',
};
const assertFailure = (result) => {
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(
    result.stderr,
    JSON.stringify({
      error: 'Paperclip roster unavailable',
      delivery: 'unverified',
    }) + '\n',
  );
};
const run = (t, cmd, response, fail = false) => {
  const dir = mkdtempSync(join(tmpdir(), 'roster-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(
    join(dir, 'paperclipai'),
    `#!/bin/sh
test "$*" = "agent list -C ${companyId} --json" || exit 13
printf '%s' 'private-marker' >&2
printf '%s' "$FIXTURE"
exit ${fail ? 1 : 0}
`,
    { mode: 0o700 },
  );
  const p = spawnSync(process.execPath, ['control-plane/fleet-control.ts', ...(cmd ? [cmd] : [])], {
    encoding: 'utf8',
    timeout: 5000,
    env: {
      NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE,
      PATH: dir,
      HOME: dir,
      FIXTURE: response,
    },
  });
  assert.doesNotMatch(p.stdout + p.stderr, /private-marker/);
  if (p.status === 0) assert.equal(p.stderr, '');
  else assertFailure(p);
  return p;
};
for (const cmd of ['status', 'health', ''])
  test(cmd + ' roster', (t) => {
    const p = run(
      t,
      cmd,
      JSON.stringify([
        agent,
        { ...agent, id: '72408921-0094-4ffb-b4f4-f24db9026191', status: 'paused' },
      ]),
    );
    assert.equal(p.status, 0);
    assert.deepEqual(JSON.parse(p.stdout), {
      companyId,
      registered: 2,
      byStatus: { running: 1, paused: 1 },
      delivery: 'unverified',
    });
  });
for (const [label, raw] of Object.entries({
  empty: [],
  foreign: [{ ...agent, companyId: 'foreign' }],
  mixed: [agent, { ...agent, id: companyId, companyId: agent.id }],
  duplicate: [agent, agent],
  bad: [{ ...agent, id: null }],
  invalidId: [{ ...agent, id: 'not-an-id' }],
  missingId: [{ ...agent, id: undefined }],
  missingCompany: [{ ...agent, companyId: undefined }],
  missingStatus: [{ ...agent, status: undefined }],
  statusNumber: [{ ...agent, status: 1 }],
  primitive: [1],
  missing: [null],
  unknown: [{ ...agent, status: 'private-marker' }],
  invalid: { error: 'private-marker' },
}))
  test(label, (t) => {
    assert.equal(run(t, 'status', JSON.stringify(raw)).status, 1);
  });
test('provider failure', (t) =>
  assert.equal(run(t, 'health', JSON.stringify([agent]), true).status, 1));
test('malformed', (t) => assert.equal(run(t, 'status', 'private-marker').status, 1));
test('missing CLI', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'roster-absent-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, ['control-plane/fleet-control.ts', 'status'], {
    encoding: 'utf8',
    timeout: 5000,
    env: { NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE, PATH: dir, HOME: dir },
  });
  assertFailure(result);
});
test('controller timeout', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'roster-timeout-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'paperclipai'), '#!/bin/sh\nexec /bin/sleep 30\n', { mode: 0o700 });
  const result = spawnSync(process.execPath, ['control-plane/fleet-control.ts', 'health'], {
    encoding: 'utf8',
    timeout: 22000,
    env: { NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE, PATH: dir, HOME: dir },
  });
  assertFailure(result);
});
test('two agents sharing a status are both counted', (t) => {
  const result = run(t, 'status', JSON.stringify([agent, { ...agent, id: companyId }]));
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), {
    companyId,
    registered: 2,
    byStatus: { running: 2 },
    delivery: 'unverified',
  });
});
test('neighbor commands stay on the correct adapter', (t) => {
  const home = mkdtempSync(join(tmpdir(), 'roster-fixtures-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const root = join(home, '.agentskills');
  const controller = join(root, 'control-plane/fleet-control.ts');
  for (const path of [
    'control-plane/fleet-control.ts',
    'bin/lib/sovereign-8-pillar-agent-telemetry.ts',
    'bin/lib/telemetry-privacy.ts',
  ]) {
    mkdirSync(join(root, path, '..'), { recursive: true });
    copyFileSync(path, join(root, path));
  }
  const call = (...args) => {
    const result = spawnSync(
      process.execPath,
      [args[0] === 'sync' ? controller : 'control-plane/fleet-control.ts', ...args],
      {
        encoding: 'utf8',
        timeout: 9000,
        env: { HOME: home, PATH: home, NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE },
      },
    );
    assert.equal(result.status, 0);
    return result.stdout;
  };
  if (JSON.parse(call('usage')).skillsRoot !== root)
    return t.skip('controller has a fixed production adapter directory');
  for (const dir of ['bin', 'mcp-servers', 'logs']) mkdirSync(join(root, dir), { recursive: true });
  writeFileSync(join(root, 'bin', 'serene-convergence-loop.ts'), 'throw Error("stale adapter")');
  assert.equal(JSON.parse(call('converge'))[0].action, 'HISTORICAL_UNVERIFIED');
  assert.match(call('converge', '--help'), /--input/);
  for (const [cmd, entry] of Object.entries({
    sync: 'fleet-cr-sync',
    'cloudflare-harden': 'cloudflare-free-tier-hardener',
  })) {
    writeFileSync(
      join(root, 'bin', entry + '.ts'),
      `process.stdout.write(JSON.stringify(['${cmd}',...process.argv.slice(2)]))`,
    );
    assert.deepEqual(JSON.parse(call(cmd, 'sample')), [cmd, 'sample']);
  }
  const source = readFileSync('mcp-servers/paperclip-mcp-stdio-runner.mjs', 'utf8');
  const start = source.indexOf('function runPaperclipSql(');
  const end = source.indexOf('function runPaperclipControlPlaneMcpServer(');
  assert.ok(start > 0 && end > start);
  const issues = [{ identifier: 'TEST-1', status: 'todo', title: 'Review\n- **[[new line]]**' }];
  const fixture =
    source.slice(0, start) +
    'function runPaperclipSql(){return ' +
    JSON.stringify(JSON.stringify(issues)) +
    ';}\n' +
    source.slice(end);
  const runner = join(root, 'mcp-servers', 'paperclip-mcp-stdio-runner.mjs');
  writeFileSync(runner, fixture);
  const replies = call('wiki-sync')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.deepEqual(
    replies.map((reply) => reply.id),
    [1, 2],
  );
  const receipt = JSON.parse(replies[1].result.content[0].text);
  assert.equal(receipt.issuesSynced, 1);
  assert.match(readFileSync(receipt.wikiPath, 'utf8'), /Review - /);
  assert.equal(JSON.parse(call('promptfoo-eval')).passed, true);
  assert.ok(call('cloudflare-telemetry-worker').length > 100);
  const statusReport = JSON.parse(call('voicekit-status'));
  assert.equal(statusReport.ok, true);
  assert.equal(statusReport.voicekit.balanceVerified, false);
  assert.equal(statusReport.voicekit.remainingUsd, null);
  assert.equal(statusReport.voicekit.alertStatus, 'unknown');
  const status = JSON.parse(call('telemetry-status'));
  assert.equal(status.langfuseSpooledTraces, 0);
  writeFileSync(join(root, 'logs', 'langfuse-spool.jsonl'), '{}\n\n{}\n');
  assert.equal(JSON.parse(call('telemetry-status')).langfuseSpooledTraces, 2);
});

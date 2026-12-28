import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const repo = resolve(import.meta.dirname, '..');
const fleet = join(repo, 'control-plane/fleet-control.ts');
const companyId = '72408921-0094-4ffb-b4f4-f24db9026191';
const agent = {
  id: '48b44790-8e8a-44ca-8989-e871d41b51e5',
  companyId,
  status: 'running',
  name: 'private-marker',
};
const assertFailure = (result) => {
  assert.ifError(result.error);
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
printf '%s\\000' "$@" >> "$HOME/invocation"
printf '%s' 'private-marker' >&2
printf '%s' "$FIXTURE"
exit ${fail ? 1 : 0}
`,
    { mode: 0o700 },
  );
  const p = spawnSync(process.execPath, [fleet, ...(cmd ? [cmd] : [])], {
    encoding: 'utf8',
    timeout: 5000,
    env: {
      NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE,
      PATH: dir,
      HOME: dir,
      FIXTURE: response,
    },
  });
  assert.ifError(p.error);
  assert.equal(readFileSync(join(dir, 'invocation'), 'utf8'), ['agent', 'list', '-C', companyId, '--json', ''].join('\0'));
  assert.doesNotMatch(p.stdout + p.stderr, /private-marker/);
  if (p.status === 0) assert.equal(p.stderr, '');
  else assertFailure(p);
  return p;
};
for (const cmd of ['status', 'health', ''])
  test((cmd || 'default') + ' roster', (t) => {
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
test('the complete roster preserves every supported state', (t) => {
  const states = ['idle', 'running', 'active', 'paused', 'pending_approval', 'error', 'terminated'];
  const rows = states.map((status, index) => ({ ...agent, id: agent.id.slice(0, -1) + index, status }));
  const result = run(t, 'status', JSON.stringify(rows));
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), {
    companyId,
    registered: states.length,
    byStatus: Object.fromEntries(states.map(status => [status, 1])),
    delivery: 'unverified',
  });
});
for (const [label, raw] of Object.entries({
  empty: [],
  foreign: [{ ...agent, companyId: 'foreign' }],
  mixed: [agent, { ...agent, id: companyId, companyId: agent.id }],
  duplicate: [agent, agent],
  conflictingDuplicate: [agent, { ...agent, status: 'paused' }],
  malformedTail: [agent, { ...agent, id: companyId, status: 'unknown' }],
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
  const result = spawnSync(process.execPath, [fleet, 'status'], {
    encoding: 'utf8',
    timeout: 5000,
    env: { NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE, PATH: dir, HOME: dir },
  });
  assertFailure(result);
});
test('controller timeout', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'roster-timeout-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const stub = join(dir, 'slow.mjs');
  writeFileSync(stub, `
    import { appendFileSync } from 'node:fs';
    const log = process.env.HOME + '/lifecycle';
    process.once('SIGTERM', () => { appendFileSync(log, 'terminated'); process.exit(1); });
    appendFileSync(log, 'started ');
    setTimeout(() => process.exit(2), 30000);
  `);
  writeFileSync(join(dir, 'paperclipai'), '#!/bin/sh\nexec "$NODE" "$HOME/slow.mjs"\n', { mode: 0o700 });
  const result = spawnSync(process.execPath, [fleet, 'health'], {
    encoding: 'utf8',
    timeout: 22000,
    env: { NODE: process.execPath, NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE, PATH: dir, HOME: dir },
  });
  assertFailure(result);
  assert.equal(readFileSync(join(dir, 'lifecycle'), 'utf8'), 'started terminated');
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
test('neighbor commands stay on the correct adapter', async (t) => {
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
    copyFileSync(join(repo, path), join(root, path));
  }
  const preload = join(home, 'local-only.mjs');
  writeFileSync(preload, `
    import fs from 'node:fs';
    const exists = fs.existsSync;
    fs.existsSync = path => path !== '/home/professormanhattan/ai/repos/agent-skills' && exists(path);
  `);
  const call = (...args) => {
    const result = spawnSync(
      process.execPath,
      ['--import', pathToFileURL(preload).href, args[0] === 'sync' ? controller : fleet, ...args],
      {
        encoding: 'utf8',
        timeout: 9000,
        env: { HOME: home, PATH: home, NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE },
      },
    );
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  assert.equal(JSON.parse(call('usage')).skillsRoot, root);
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
  const source = readFileSync(join(repo, 'mcp-servers/paperclip-mcp-stdio-runner.mjs'), 'utf8');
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
  for (const reply of replies) {
    assert.equal(reply.jsonrpc, '2.0');
    assert.ok(!Object.hasOwn(reply, 'error'));
  }
  assert.equal(replies[0].result.serverInfo.name, 'paperclip-control-plane-mcp');
  const receipt = JSON.parse(replies[1].result.content[0].text);
  assert.equal(receipt.issuesSynced, 1);
  assert.equal(receipt.wikiPath, join(home, '.openclaw/wiki/PAPERCLIP-BACKLOG.md'));
  const entries = readFileSync(receipt.wikiPath, 'utf8').split('\n').filter(line => line.startsWith('- '));
  assert.equal(entries.length, 1);
  assert.match(entries[0], /TEST-1.*Review - /);
  for (const method of ['promptfoo-eval', 'telemetry-check']) {
    const report = JSON.parse(call(method));
    assert.equal(report.passed, true);
    assert.equal(report.scope, 'offline-fixtures');
    assert.equal(report.liveFleetVerified, false);
    assert.equal(report.promptfooExecuted, false);
    assert.ok(report.checks.length > 0);
    assert.equal(report.totalChecks, report.checks.length);
    assert.equal(report.passedChecks, report.totalChecks);
    assert.ok(report.checks.every(check => check.passed === true));
  }
  const worker = join(home, 'generated.mts');
  writeFileSync(worker, call('cloudflare-telemetry-worker'));
  const { default: handler } = await import(pathToFileURL(worker).href);
  const url = 'https://example.invalid/api/telemetry/langfuse';
  assert.equal((await handler.fetch(new Request(url), {})).status, 405);
  assert.equal((await handler.fetch(new Request(url, { method: 'POST' }), {})).status, 503);
  const statusReport = JSON.parse(call('voicekit-status'));
  assert.equal(statusReport.ok, true);
  assert.equal(statusReport.voicekit.balanceVerified, false);
  assert.equal(statusReport.voicekit.remainingUsd, null);
  assert.equal(statusReport.voicekit.alertStatus, 'unknown');
  const status = JSON.parse(call('telemetry-status'));
  assert.equal(status.langfuseSpooledTraces, 0);
  writeFileSync(join(root, 'logs', 'langfuse-spool.jsonl'), '{}\n\n{}\n');
  writeFileSync(join(root, 'logs', 'telemetry-8pillar-spool.jsonl'), '{}\n');
  const updated = JSON.parse(call('telemetry-status'));
  assert.equal(updated.langfuseSpooledTraces, 2);
  assert.equal(updated.eightPillarSpooledEvents, 1);
});

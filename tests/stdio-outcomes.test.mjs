import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildGa4MeasurementProtocolPayload, buildGa4ServerPurchaseEvent } from '../bin/lib/sovereign-8-pillar-agent-telemetry.ts';

function fixture(t, journal = false) {
  const home = mkdtempSync(join(tmpdir(), 'stdio outcomes '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const run = (server, input) => {
    const child = spawnSync(process.execPath, ['mcp-servers/paperclip-mcp-stdio-runner.mjs', server], {
      env: { HOME: home, PATH: home, EMDASH_RTK_TELEMETRY_JOURNAL: journal ? '1' : '0' },
      input, encoding: 'utf8', timeout: 5000,
    });
    assert.ifError(child.error);
    return child;
  };
  function call(server, name, args = {}) {
    const child = run(server + '-mcp', JSON.stringify({
      jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name, arguments: args, _meta: {
        'io.modelcontextprotocol/protocolVersion': '2026-07-28',
        'io.modelcontextprotocol/clientCapabilities': {},
      } },
    }) + '\n');
    assert.equal(child.status, 0, child.stderr);
    const reply = JSON.parse(child.stdout);
    if (reply.error) {
      assert.equal(reply.error.code, -32602);
      return null;
    }
    return reply.result.isError ? null : JSON.parse(reply.result.content[0].text);
  }
  return { home, run, call };
}

test('delegated driver preserves output, numeric codes and abnormal termination', t => {
  const { home, run } = fixture(t);
  const bin = join(home, '.local', 'bin');
  mkdirSync(bin, { recursive: true });
  const driver = join(bin, 'cua-driver');
  for (const [action, status] of [['exit 0', 0], ['exit 7', 7], ['kill -TERM $$', 1]]) {
    writeFileSync(driver, '#!/bin/sh\n[ "$1" = mcp ] || exit 4\n/bin/cat\n' + action + '\n', { mode: 0o700 });
    const input = 'x'.repeat(262144) + '\n';
    const result = run('cua-driver', input);
    assert.equal(result.stdout.length, input.length);
    assert.equal(result.stdout, input);
    assert.equal(result.status, status);
  }
  writeFileSync(driver, '#!/missing-interpreter\n');
  const failed = run('cua-driver', '');
  assert.equal(failed.status, 1);
  assert.doesNotMatch(failed.stderr, /Unhandled|node:events/);
});

test('flag previews require actual observations, preserve variants and reject invalid IDs', t => {
  const { call } = fixture(t);
  const preview = fields => call('posthog', 'posthog_capture_feature_flag_eval', { flagKey: 'rollout', ...fields });
  for (const fields of [{}, { flagValue: ' ' }, { flagValue: true, flagKey: ' ' },
    { flagValue: true, traceId: '0'.repeat(32) }, { flagValue: false, traceId: 'bad' }])
    assert.equal(preview(fields), null);
  for (const flagValue of [false, true, 'control']) {
    const result = preview({ flagValue });
    assert.equal(result.delivered, false);
    assert.equal(result.properties.$feature_flag_response, flagValue);
    assert.match(result.properties.trace_id, /^(?!0{32})[0-9a-f]{32}$/);
  }
});

test('generation rejects invalid observations before recording a single correlated receipt', t => {
  const { home, call } = fixture(t);
  const generate = fields => call('posthog', 'posthog_capture_ai_generation', { model: 'fixture', ...fields });
  for (const fields of [{ model: ' ' }, { latencySeconds: -1 }, { provider: ' ' }, { traceId: '0'.repeat(32) }])
    assert.equal(generate(fields), null);
  const traceId = 'a'.repeat(32);
  const result = generate({ traceId, latencySeconds: 0 });
  assert.equal(result.delivered, false);
  const saved = JSON.parse(readFileSync(join(home, '.agentskills/logs/telemetry-8pillar-spool.jsonl'), 'utf8'));
  assert.deepEqual(saved, result.recorded);
  assert.equal(saved.traceId, traceId);
  assert.equal(saved.latencySeconds, 0);
});

for (const journal of [false, true]) test('RTK trace ID survives local storage journal=' + journal, t => {
  const { call } = fixture(t, journal);
  const result = call('langfuse', 'langfuse_trace_ingest', {
    name: 'fixture', rtk: { eligible_bash_tool_events: 2, filtered_bash_tool_events: 1 },
  });
  assert.equal(result.delivered, false);
  assert.match(result.traceId, /^[a-f0-9]{32}$/);
  assert.equal(call('langfuse', 'langfuse_spool_status').recent[0].traceId, result.traceId);
});

test('GA4 preview and both library builders deny ad personalization using consent', t => {
  const { call } = fixture(t);
  const fields = { eventName: 'checkout', clientId: 'local', sessionId: '1', traceId: 'a'.repeat(32) };
  const preview = call('ga4-gtm', 'ga4_send_measurement_event', fields);
  assert.equal(preview.delivered, false);
  for (const payload of [preview.payload, buildGa4MeasurementProtocolPayload(fields),
    buildGa4ServerPurchaseEvent({ ...fields, transactionId: 'fixture', value: 1 })]) {
    assert.equal(payload.consent?.ad_personalization, 'DENIED');
    assert.equal(Object.hasOwn(payload, 'non_personalized_ads'), false);
  }
});

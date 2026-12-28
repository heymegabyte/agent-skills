import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readTelemetryReceipts } from '../control-plane/rtk-telemetry-journal.mjs';

function fixture(t, journal = false) {
  const home = mkdtempSync(join(tmpdir(), 'mcp-local-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const logs = join(home, '.agentskills', 'logs');
  mkdirSync(logs, { recursive: true });
  function call(name, args = {}, server = 'langfuse-mcp') {
    const request = {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name,
        arguments: args,
        _meta: {
          'io.modelcontextprotocol/protocolVersion': '2026-07-28',
          'io.modelcontextprotocol/clientCapabilities': {},
        },
      },
    };
    const result = spawnSync(
      process.execPath,
      ['mcp-servers/paperclip-mcp-stdio-runner.mjs', server],
      {
        input: JSON.stringify(request) + '\n',
        encoding: 'utf8',
        timeout: 5000,
        env: { HOME: home, PATH: home, EMDASH_RTK_TELEMETRY_JOURNAL: journal ? '1' : '0' },
      },
    );
    assert.equal(result.status, 0, result.stderr);
    const reply = JSON.parse(result.stdout);
    assert.ok(reply.result, result.stdout);
    return reply.result.isError ? { error: true } : JSON.parse(reply.result.content[0].text);
  }
  return { logs, call };
}
const score = 'langfuse_ingest_eval_score';
const args = { traceId: 'a'.repeat(32), name: 'quality', value: 1, comment: 'user@example.com' };
test('scores are durable, typed and separate from trace replay', (t) => {
  const { logs, call } = fixture(t);
  const file = join(logs, 'langfuse-scores.jsonl');
  assert.equal(call(score, args).delivered, false);
  assert.equal(call(score, { ...args, value: 'good' }).spooled, true);
  assert.equal(call(score, { ...args, dataType: 'BOOLEAN', value: 2 }).error, true);
  assert.equal(call(score, { ...args, traceId: '0'.repeat(32) }).error, true);
  const text = readFileSync(file, 'utf8');
  assert.doesNotMatch(text, /user@example.com/);
  assert.deepEqual(
    text
      .trim()
      .split('\n')
      .map((s) => JSON.parse(s).dataType),
    ['NUMERIC', 'CATEGORICAL'],
  );
  assert.equal(statSync(file).mode & 0o777, 0o600);
  assert.equal(call('langfuse_spool_status').totalSpooled, 0);
});
test('write failure cannot report success', (t) => {
  const { logs, call } = fixture(t);
  mkdirSync(join(logs, 'langfuse-scores.jsonl'));
  assert.equal(call(score, args).error, true);
});
for (const journal of [true, false])
  test('private trace summaries journal=' + journal, (t) => {
    const { logs, call } = fixture(t, journal);
    const file = join(logs, 'langfuse-spool.jsonl');
    if (!journal) writeFileSync(file, 'private-corrupt\n{"input":"private-legacy"}\n');
    const reply = call('langfuse_trace_ingest', {
      name: 'test',
      input: 'private-input',
      output: 'private-output',
      metadata: { password: 'private-value' },
    });
    assert.match(reply.traceId, /^[0-9a-f]{32}$/);
    assert.equal(reply.delivered, false);
    const data = journal
      ? JSON.stringify(readTelemetryReceipts(logs))
      : readFileSync(file, 'utf8').trim().split('\n').at(-1);
    assert.doesNotMatch(data, /private-/);
    const status = call('langfuse_spool_status');
    assert.equal(status.totalSpooled, journal ? 1 : 3);
    assert.doesNotMatch(JSON.stringify(status), /private-/);
    assert.equal(call('langfuse_spool_status', { limit: 1 }).recent.length, 1);
  });
test('audit preserves authority and mount', (t) => {
  const { call } = fixture(t);
  assert.equal(
    call('langfuse_v4_otlp_audit', { endpointUrl: 'bad/api/public/otel/v1/traces' }).error,
    true,
  );
  assert.equal(
    call('langfuse_v4_otlp_audit', { endpointUrl: 'https://example.org/base' })
      .normalizedV4EndpointUrl,
    'https://example.org/base/api/public/otel/v1/traces',
  );
});
test('PostHog local receipt protects event fields', (t) => {
  const { logs, call } = fixture(t);
  call(
    'posthog_capture_ai_generation',
    { model: 'local', event: 'fake', sink: 'fake', password: 'private-value' },
    'posthog-mcp',
  );
  const text = readFileSync(join(logs, 'telemetry-8pillar-spool.jsonl'), 'utf8');
  assert.doesNotMatch(text, /fake|private-value/);
  assert.equal(JSON.parse(text).event, '$ai_generation');
});

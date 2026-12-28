import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  appendFileSync,
  chmodSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { LangfuseSafeClient } from '../bin/lib/langfuse-safe.ts';

const event = { id: 'sample', name: 'fixture' };
function fixture(t: TestContext, fetchImpl: typeof fetch) {
  const dir = mkdtempSync(join(tmpdir(), 'trace-check-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const spoolFilePath = join(dir, 'events.jsonl');
  const options = {
    spoolFilePath,
    publicKey: 'fixture',
    secretKey: 'fixture',
    baseUrl: 'https://cloud.langfuse.com',
    fetchImpl,
  };
  return { client: new LangfuseSafeClient(options), file: spoolFilePath, options };
}
test('OTLP rejects malformed partial success', async (t) => {
  const { client } = fixture(t, async () => Response.json({ partialSuccess: 'invalid' }));
  const result = await client.traceSafe(event);
  assert.equal(result.delivered, false);
  assert.equal(result.spooled, true);
});
test('wire, spool and diagnostic messages exclude private fields', async (t) => {
  let wire = '';
  const { client, file } = fixture(t, async (_, init) => {
    wire = String(init?.body);
    throw Error('fixture-private');
  });
  const result = await client.traceSafe({
    ...event,
    input: { token: 'fixture-private' },
    output: 'dev@example.org',
    metadata: { authorization: 'fixture-private' },
  });
  assert.ok(result.spooled);
  assert.ok(
    !/fixture-private|dev@example/.test(wire + readFileSync(file, 'utf8') + JSON.stringify(result)),
  );
});
test('replay preserves concurrent writes and malformed records', async (t) => {
  const { client, file } = fixture(t, async () => {
    appendFileSync(file, JSON.stringify({ event: { ...event, id: 'later' } }) + '\n');
    return Response.json({});
  });
  writeFileSync(file, JSON.stringify({ event }) + '\nmalformed\n', { mode: 0o600 });
  assert.deepEqual(await client.replaySpool(), { replayed: 1, remaining: 2 });
  assert.match(readFileSync(file, 'utf8'), /later/);
  assert.match(readFileSync(file, 'utf8'), /malformed/);
});
test('one JSONL owner drains at a time, including after interruption', async (t) => {
  const { file, client, options } = fixture(t, async () => {
    const peer = new LangfuseSafeClient({
      ...options,
      fetchImpl: async () => assert.fail('duplicate delivery'),
    });
    assert.deepEqual(await peer.replaySpool(), { replayed: 0, remaining: 1 });
    return Response.json({});
  });
  writeFileSync(file + '.replaying', JSON.stringify({ event }) + '\n', { mode: 0o600 });
  assert.deepEqual(await client.replaySpool(), { replayed: 1, remaining: 0 });
});
test('timeouts cover non-cooperative transports and stalled response parsing', async (t) => {
  for (const request of [
    async () => new Promise<Response>(() => {}),
    async () => new Response(new ReadableStream()),
  ]) {
    const { options } = fixture(t, request);
    const client = new LangfuseSafeClient({ ...options, timeoutMs: 25 });
    const start = Date.now();
    const result = await client.traceSafe(event);
    assert.ok(result.spooled && !result.delivered);
    assert.equal(await client.getPromptWithFallback('test', 'fallback'), 'fallback');
    assert.ok(Date.now() - start < 2000);
  }
});
test('positive prompt responses do not count as delivered traces', async (t) => {
  const { client } = fixture(t, async () => Response.json({ prompt: 'local' }));
  assert.equal(await client.getPromptWithFallback('test', 'fallback'), 'local');
  assert.equal(client.getCircuitState().totalDelivered, 0);
});
test('unrelated legacy 2xx responses never count as acknowledgments', async (t) => {
  const { options } = fixture(t, async () => Response.json({ errors: ['bad'] }));
  const client = new LangfuseSafeClient({ ...options, baseUrl: 'https://example.org' });
  assert.equal((await client.traceSafe(event)).delivered, false);
});
test('unsafe fallback files are refused without false claims', async (t) => {
  const { file, options } = fixture(t, async () => assert.fail('unconfigured'));
  writeFileSync(file, 'existing', { mode: 0o600 });
  // Creation modes are filtered by the process umask. Set the fixture explicitly.
  chmodSync(file, 0o644);
  assert.equal(statSync(file).mode & 0o777, 0o644);
  const result = await new LangfuseSafeClient({
    ...options,
    publicKey: '',
    secretKey: '',
  }).traceSafe(event);
  assert.equal(result.spooled, false);
  assert.doesNotMatch(result.error ?? '', /spooled locally/);
  assert.equal(readFileSync(file, 'utf8'), 'existing');
});

test('only a valid health response resets the circuit', async (t) => {
  let response = new Response('login page');
  const { options } = fixture(t, async () => response);
  const client = new LangfuseSafeClient({ ...options, failureThreshold: 1, timeoutMs: 100 });
  for (response of [
    response,
    Response.json({ status: 'down' }),
    new Response(null, { status: 204 }),
    new Response(new ReadableStream()),
  ]) {
    const health = await client.probeHealth();
    assert.equal(health.healthy, false);
    assert.equal(health.circuitOpen, true);
  }
  response = Response.json({ status: 'OK', version: '1.0' });
  const healthy = await client.probeHealth();
  assert.equal(healthy.healthy, true);
  assert.equal(healthy.circuitOpen, false);
});

test('prompt replies cannot poison a cached value with unrelated or blank content', async (t) => {
  let response = Response.json({ name: 'one', type: 'text', prompt: 'good' });
  const { options } = fixture(t, async () => response);
  const client = new LangfuseSafeClient({ ...options, failureThreshold: 10 });
  assert.equal(await client.getPromptWithFallback('one', 'default'), 'good');
  for (const payload of [
    { name: 'two', prompt: 'wrong' },
    { type: 'chat', prompt: 'wrong' },
    { prompt: '  ' },
    { prompt: 'x'.repeat(1024 * 1024) },
  ]) {
    response = Response.json(payload);
    assert.ok((await client.getPromptWithFallback('one', 'default')) === 'good');
  }
  assert.equal(client.getCircuitState().totalFallbackHits, 4);
});

test('oversized and malformed UTF-8 acknowledgements stay queued', async (t) => {
  const encoder = new TextEncoder();
  const bad = new Uint8Array([
    ...encoder.encode('{"partialSuccess":{"errorMessage":"'),
    255,
    ...encoder.encode('"}}'),
  ]);
  for (const bytes of [encoder.encode(' '.repeat(65536) + '{}'), bad]) {
    const { client } = fixture(t, async () => new Response(bytes));
    const result = await client.traceSafe(event);
    assert.equal(result.delivered, false);
    assert.equal(result.spooled, true);
  }
});

test('reject invalid trace times and usage before transport or replay', async (t) => {
  let sends = 0;
  const { client } = fixture(t, async () => {
    sends++;
    return Response.json({});
  });
  for (const extra of [
    { timestamp: '2026-02-30T00:00:00Z' },
    { timestamp: '2026-01-01' },
    { usage: { totalTokens: -1 } },
    { usage: { promptTokens: 1.5 } },
    { usage: { totalCostUsd: NaN } },
  ]) {
    const result = await client.traceSafe({ ...event, ...extra });
    assert.equal(result.delivered, false);
    assert.equal(result.spooled, false);
  }
  assert.equal(sends, 0);
  assert.equal(
    (
      await client.traceSafe({
        ...event,
        timestamp: '2024-02-29T00:00:00Z',
        usage: { totalTokens: 0, totalCostUsd: 0 },
      })
    ).delivered,
    true,
  );
});

test('abandoned response readers cancel their source on timeout', async (t) => {
  let cancelled = false;
  const { options } = fixture(
    t,
    async () =>
      new Response(
        new ReadableStream({
          cancel() {
            cancelled = true;
          },
        }),
      ),
  );
  const client = new LangfuseSafeClient({ ...options, timeoutMs: 25 });
  assert.equal((await client.traceSafe(event)).spooled, true);
  assert.equal(cancelled, true);
});

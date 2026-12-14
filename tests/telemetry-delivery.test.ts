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

import assert from 'node:assert/strict';
import test from 'node:test';
import { stripTypeScriptTypes } from 'node:module';
import { generateCloudflareFirstPartyTelemetryWorkerSource } from '../bin/lib/sovereign-8-pillar-agent-telemetry.ts';

const source = stripTypeScriptTypes(generateCloudflareFirstPartyTelemetryWorkerSource());
const worker = (
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
).default;
function send(path, env = {}, method = 'POST') {
  return worker.fetch(
    new Request('https://example.org' + path, {
      method,
      headers: {
        cookie: 'private',
        authorization: 'private',
        'content-type': 'application/json',
        'x-internal': 'private',
      },
      body: method === 'POST' ? '{}' : undefined,
    }),
    env,
  );
}
test('failures and timeouts cannot claim storage', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('offline');
  });
  const response = await send('/ph/e/');
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /spooledAtEdge.*true/);
  mock.mock.mockImplementation(async () => {
    throw new DOMException('timeout', 'TimeoutError');
  });
  assert.equal((await send('/g/collect')).status, 504);
});
test('unconfigured, unsupported and near-match paths fail locally', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response());
  for (const path of [
    '/unknown',
    '/g/collect-other',
    '/api/telemetry/langfuse2',
    '/cwv/beacon',
    '/api/telemetry/sentry',
    '/api/telemetry/langfuse',
    '/ai-gateway/test',
  ])
    assert.ok((await send(path)).status >= 400, path);
  assert.equal((await send('/ph/e/', {}, 'DELETE')).status, 405);
  assert.equal(mock.mock.callCount(), 0);
});
test('forward selected headers, body and upstream status without cookies or redirects', async (t) => {
  const mock = t.mock.method(
    globalThis,
    'fetch',
    async () =>
      new Response('limited', {
        status: 429,
        headers: { 'set-cookie': 'private', 'retry-after': '1' },
      }),
  );
  const r = await send('/ph/e/?v=1');
  const [url, init] = mock.mock.calls[0].arguments;
  assert.equal(String(url), 'https://us.i.posthog.com/e/?v=1');
  assert.equal(init.redirect, 'manual');
  assert.equal(await new Response(init.body).text(), '{}');
  for (const key of ['cookie', 'authorization', 'x-internal'])
    assert.equal(init.headers.has(key), false);
  assert.equal(r.status, 429);
  assert.equal(r.headers.get('retry-after'), '1');
  assert.equal(r.headers.has('set-cookie'), false);
  assert.equal(await r.text(), 'limited');
  mock.mock.mockImplementation(async () => Response.redirect('https://example.com'));
  assert.equal((await send('/ph/e/')).status, 502);
});
test('asset host and configured collector', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response());
  await send('/ph/static/array.js', {}, 'GET');
  assert.equal(
    String(mock.mock.calls[0].arguments[0]),
    'https://us-assets.i.posthog.com/static/array.js',
  );
  assert.equal(
    (await send('/cwv/beacon', { CWV_INGEST_URL: 'https://collector.example/metrics' })).status,
    200,
  );
  assert.equal(String(mock.mock.calls[1].arguments[0]), 'https://collector.example/metrics');
});

test('private collector bindings receive only the selected payload', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response());
  const collector = {
    async fetch(request) {
      assert.equal(request.headers.has('authorization'), false);
      assert.equal(await request.text(), '{}');
      return new Response(new URL(request.url).pathname, { status: 201 });
    },
  };
  for (const [path, target] of [
    ['/ai-gateway/test', '/v1/test'],
    ['/api/telemetry/langfuse', '/api/public/otel/v1/traces'],
  ]) {
    const response = await send(path, { AI_COLLECTOR: collector, LANGFUSE_COLLECTOR: collector });
    assert.equal(response.status, 201);
    assert.equal(await response.text(), target);
  }
  assert.equal(mock.mock.callCount(), 0);
});

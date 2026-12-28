import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const text = readFileSync(
  new URL('../08-deploy-and-runtime-verification/uptime-and-health.md', import.meta.url),
  'utf8',
);
const source = [...text.matchAll(/^```js\n([\s\S]*?)^```/gm)].map((match) => match[1]).join('\n');
const {
  health,
  observe,
  scheduled,
  default: worker,
} = await import('data:text/javascript,' + encodeURIComponent(source));
const request = { cf: { colo: 'SJC' } };
const env = {
  RELEASE: { id: 'build-7' },
  DB: { prepare: (sql) => sql === 'SELECT 1 AS ready' && { first: async () => ({ ready: 1 }) } },
  KV: { get: async (key) => (key === '__health' ? 'ready' : null) },
  R2: { head: async (key) => (key === '__health' ? { key } : null) },
};
const target = 'https://example.org/api/health';

test('shallow reads need only release metadata and never cache a success', async () => {
  const response = await health(request, { RELEASE: env.RELEASE });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const result = await response.json();
  assert.deepEqual(result, {
    status: 'ok',
    version: 'build-7',
    region: 'SJC',
    timestamp: new Date(result.timestamp).toISOString(),
  });
  assert.equal((await health(request, {})).status, 503);
  const deep = await health(request, env, true);
  assert.equal(deep.status, 200);
  assert.deepEqual((await deep.json()).checks, { d1: 'ok', kv: 'ok', r2: 'ok' });
});

test('missing sentinels, errors and stalls degrade only affected probes', async () => {
  for (const head of [
    async () => null,
    () => {
      throw Error('private failure');
    },
    async () => ({ key: 'bad' }),
  ]) {
    const res = await health(request, { ...env, R2: { head } }, true);
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.status, 'degraded');
    assert.deepEqual(body.checks, { d1: 'ok', kv: 'ok', r2: 'error' });
    assert.ok(!JSON.stringify(body).includes('private failure'));
  }
  const res = await health(
    request,
    {
      ...env,
      KV: { get: async () => null },
      DB: { prepare: () => ({ first: () => new Promise(() => {}) }) },
    },
    true,
    10,
  );
  assert.equal(res.status, 503);
  assert.deepEqual((await res.json()).checks, { d1: 'timeout', kv: 'error', r2: 'ok' });
});

test('the observer rejects redirects, mismatched versions and malformed or stale bodies', async () => {
  const read = async (url, options) => {
    assert.equal(url, target);
    assert.equal(options.redirect, 'manual');
    assert.equal(options.cache, 'no-store');
    assert.ok(options.signal instanceof AbortSignal);
    return health(request, env);
  };
  assert.equal(await observe(target, 'build-7', read), true);
  assert.equal(await observe(target, 'build-8', read), false);
  const valid = await (await health(request, env)).json();
  for (const patch of [
    { status: 'error' },
    { region: '' },
    { timestamp: 'bad' },
    { timestamp: new Date(0).toISOString() },
    { timestamp: new Date(Date.now() + 120000).toISOString() },
  ]) {
    assert.equal(
      await observe(target, 'build-7', () => Response.json({ ...valid, ...patch })),
      false,
    );
  }
  for (const send of [
    () => Response.redirect(target),
    () => new Response(JSON.stringify(valid)),
    () => Response.json(valid, { status: 503 }),
    () => {
      throw Error('offline');
    },
    () => new Response('{', { headers: { 'content-type': 'application/json' } }),
  ]) {
    assert.equal(await observe(target, 'build-7', send), false);
  }
});

test('the scheduler records failure at the scheduled time and surfaces delivery failure', async () => {
  const events = [];
  const monitor = {
    TARGET: target,
    EXPECTED: 'build-7',
    REPORTS: { send: async (entry) => events.push(entry) },
  };
  const event = { scheduledTime: 12345 };
  await scheduled(event, monitor, async () => {
    throw Error('offline');
  });
  assert.deepEqual(events, [{ target, scheduledTime: 12345, ok: false }]);
  monitor.REPORTS.send = async () => {
    throw Error('queue unavailable');
  };
  await assert.rejects(
    scheduled(event, monitor, async () => health(request, env)),
    /queue unavailable/,
  );
});

test('Worker passes its event without using the runtime context as a transport', async (t) => {
  const events = [];
  const monitor = {
    TARGET: target,
    EXPECTED: 'build-7',
    REPORTS: { send: async (entry) => events.push(entry) },
  };
  t.mock.method(globalThis, 'fetch', async () => health(request, env));
  await worker.scheduled({ scheduledTime: 23456 }, monitor, { waitUntil: assert.fail });
  assert.deepEqual(events, [{ target, scheduledTime: 23456, ok: true }]);
});

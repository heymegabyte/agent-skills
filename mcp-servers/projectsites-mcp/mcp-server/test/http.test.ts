/**
 * @module test/http
 * @description Transport contract: auth, query encoding, error mapping, timeout.
 */
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { buildUrl, request, ApiError, defaultRuntime } from '../src/http.js';

const rt = (fetchImpl: typeof fetch, env: NodeJS.ProcessEnv = process.env) => ({ fetchImpl, env });

beforeEach(() => {
  process.env.PROJECT_SITES_API_KEY = 'psk_live_test';
  process.env.PROJECT_SITES_API_URL = 'https://api.example.test/';
});

afterEach(() => {
  delete process.env.PROJECT_SITES_API_KEY;
  delete process.env.PROJECT_SITES_API_URL;
  delete process.env.PROJECT_SITES_TIMEOUT_MS;
});

describe('buildUrl', () => {
  it('strips the trailing slash from the base and skips empty params', () => {
    const url = buildUrl('/api/sites', { limit: 5, offset: undefined, q: null, flag: true });
    assert.equal(url, 'https://api.example.test/api/sites?limit=5&flag=true');
  });
});

describe('request', () => {
  it('fails closed when the API key is missing', async () => {
    delete process.env.PROJECT_SITES_API_KEY;
    await assert.rejects(
      () => request(rt(async () => new Response('{}')), '/api/sites'),
      (error: unknown) => error instanceof ApiError && error.code === 'NOT_CONFIGURED',
    );
  });

  it('sets the bearer token and JSON content type on a body', async () => {
    let seen: RequestInit | undefined;
    const fetchImpl = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      seen = init;
      return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
    }) as typeof fetch;

    await request(rt(fetchImpl), '/api/sites', { method: 'POST', body: { a: 1 } });
    const headers = seen?.headers as Record<string, string>;
    assert.equal(headers.Authorization, 'Bearer psk_live_test');
    assert.equal(headers['Content-Type'], 'application/json');
    assert.equal(seen?.body, JSON.stringify({ a: 1 }));
  });

  it('surfaces the API error message as an ApiError', async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ error: { code: 'BUILD_LIMIT_REACHED', message: 'Limit reached' } }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => request(rt(fetchImpl), '/api/sites'),
      (error: unknown) =>
        error instanceof ApiError && error.status === 403 && error.code === 'HTTP_403' && /Limit reached/.test(error.message),
    );
  });

  it('returns text unchanged for non-JSON responses', async () => {
    const fetchImpl = (async () =>
      new Response('plain body', { headers: { 'content-type': 'text/plain' } })) as typeof fetch;
    assert.equal(await request(rt(fetchImpl), '/x'), 'plain body');
  });

  it('aborts and reports TIMEOUT past the budget', async () => {
    process.env.PROJECT_SITES_TIMEOUT_MS = '10';
    const fetchImpl = ((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const error = new Error('aborted');
          error.name = 'AbortError';
          reject(error);
        });
      })) as unknown as typeof fetch;

    await assert.rejects(
      () => request(rt(fetchImpl), '/slow'),
      (error: unknown) => error instanceof ApiError && error.code === 'TIMEOUT',
    );
  });

  it('wraps a transport failure as NETWORK', async () => {
    const fetchImpl = (async () => {
      throw new Error('ECONNREFUSED');
    }) as typeof fetch;
    await assert.rejects(
      () => request(rt(fetchImpl), '/x'),
      (error: unknown) => error instanceof ApiError && error.code === 'NETWORK' && /ECONNREFUSED/.test(error.message),
    );
  });
});

describe('defaultRuntime', () => {
  it('uses the global fetch and process.env', () => {
    const built = defaultRuntime();
    assert.equal(built.fetchImpl, globalThis.fetch);
    assert.equal(built.env, process.env);
  });
});

describe('response boundaries', () => {
  it('isolates credentials, origins and timeout settings for embedded clients', async () => {
    let calls = 0;
    const fetchImpl: typeof fetch = async (url, init) => {
      calls++;
      assert.equal(String(url), 'https://isolated.example.test/api/sites');
      assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer scoped');
      assert.equal(init?.redirect, 'error');
      return Response.json({ ok: true });
    };
    await assert.rejects(request(rt(fetchImpl, {}), '/api/sites'), { code: 'NOT_CONFIGURED' });
    assert.equal(calls, 0);
    await request(rt(fetchImpl, { PROJECT_SITES_API_URL: 'https://isolated.example.test', PROJECT_SITES_API_KEY: 'scoped' }), '/api/sites');
    assert.equal(calls, 1);
  });

  it('keeps the deadline active until the body settles and cancels the stream', { timeout: 1500 }, async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({ cancel() { cancelled = true; } });
    const timer = setTimeout(() => {}, 500);
    try {
      await assert.rejects(request(rt(async () => new Response(body)), '/slow', { timeoutMs: 25 }), { code: 'TIMEOUT' });
      assert.equal(cancelled, true);
    } finally {
      clearTimeout(timer);
    }
  });

  it('rejects invalid success bodies and keeps HTTP errors classified', async () => {
    const run = (body: string | null, status = 200) => request(rt(async () => new Response(body,
      { status, headers: { 'content-type': 'Application/Problem+Json; charset=utf-8' } })), '/x');
    await assert.rejects(run('{broken'), { code: 'INVALID_RESPONSE' });
    await assert.rejects(run(''), { code: 'INVALID_RESPONSE' });
    await assert.rejects(run('{"ok":false}'), { code: 'API_ERROR' });
    await assert.rejects(run('{"success":false}'), { code: 'API_ERROR' });
    await assert.rejects(run('x'.repeat(1_100_000)), { code: 'RESPONSE_TOO_LARGE' });
    await assert.rejects(run('x'.repeat(1_100_000), 503), { code: 'HTTP_503' });
    assert.equal(await run(null, 204), null);
  });

  it('rejects unsafe endpoint or body combinations without starting fetch', async () => {
    let calls = 0;
    const runtime = rt(async () => { calls++; return Response.json({}); });
    for (const path of ['//other.example.test/x', '/api/../admin', '/api/%2e%2E/admin', '/api#frag', 'user@other.example.test/']) {
      await assert.rejects(request(runtime, path), { code: 'INVALID_ENDPOINT' });
    }
    await assert.rejects(request(runtime, '/x', { method: 'POST', body: {}, form: new FormData() }), { code: 'INVALID_INPUT' });
    assert.equal(calls, 0);
  });
});

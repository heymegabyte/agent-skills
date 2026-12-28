import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import test from 'node:test';
import {
  CircuitOpenError, FetchRetryExhaustedError, TimeoutError, circuitBreaker, fetchWithRetry,
  isRetryable, withTimeout,
} from '../template/utils/fetch-with-retry.ts';

const url = 'https://example.invalid/data';
const immediate = { baseDelayMs: 0, jitter: 0 };
const unavailable = () => new Response(null, { status: 503 });

test('only designated statuses qualify and the final HTTP response remains readable', async t => {
  for (const status of [408, 429, 502, 503, 504]) assert.ok(isRetryable(new Response(null, { status })));
  for (const status of [200, 201, 400, 401, 403, 404, 500]) assert.ok(!isRetryable(new Response(null, { status })));
  const stub = t.mock.method(globalThis, 'fetch', async () => new Response('final', { status: 503 }));
  const response = await fetchWithRetry(url, {}, { ...immediate, retries: 2 });
  assert.equal(await response.text(), 'final');
  assert.equal(stub.mock.callCount(), 3);
});

test('network exhaustion retains the last HTTP status, attempt count and thrown cause', async t => {
  const failure = new TypeError('offline');
  let count = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    if (++count === 1) return unavailable();
    throw failure;
  });
  await assert.rejects(fetchWithRetry(new URL(url), {}, immediate), error => {
    assert.ok(error instanceof FetchRetryExhaustedError);
    assert.equal(error.url, url);
    assert.equal(error.attempts, 4);
    assert.equal(error.lastStatus, 503);
    assert.equal(error.cause, failure);
    return true;
  });
});

test('unsafe writes and streams are sent once, including on transport failure', async t => {
  const stub = t.mock.method(globalThis, 'fetch', async () => unavailable());
  for (const method of ['POST', 'PATCH', 'CUSTOM']) {
    await fetchWithRetry(url, { method, body: 'write' }, immediate);
  }
  await fetchWithRetry(url, { method: 'PUT', body: new ReadableStream() }, immediate);
  assert.equal(stub.mock.callCount(), 4);
  stub.mock.mockImplementation(async () => { throw new TypeError('disconnected'); });
  await assert.rejects(fetchWithRetry(url, { method: 'POST' }, immediate), { attempts: 1 });
  assert.equal(stub.mock.callCount(), 5);
});

test('repeatable requests reuse one key without changing caller headers', async t => {
  const keys: (string | null)[] = [];
  const headers = new Headers();
  t.mock.method(globalThis, 'fetch', async (_input: unknown, init: RequestInit) => {
    keys.push(new Headers(init.headers).get('Idempotency-Key'));
    return keys.length % 2 ? unavailable() : new Response('ok');
  });
  const result = await fetchWithRetry(url, { method: 'POST', body: 'x', headers }, { ...immediate, idempotent: true });
  assert.equal(await result.text(), 'ok');
  assert.ok(!headers.has('Idempotency-Key'));
  assert.match(keys[0]!, /^[0-9a-f-]{36}$/);
  assert.equal(keys[0], keys[1]);
  headers.set('idempotency-key', 'caller');
  await fetchWithRetry(url, { method: 'PATCH', headers }, immediate);
  await fetchWithRetry(url, {}, { ...immediate, idempotent: true });
  assert.deepEqual(keys.slice(2), ['caller', 'caller', null, null]);
});

test('either cancellation source stops work and preserves its own reason', async t => {
  const a = new AbortController();
  const b = new AbortController();
  const reason = new Error('cancel');
  const stub = t.mock.method(globalThis, 'fetch', async (_input: unknown, init: RequestInit) => {
    a.abort(reason);
    init.signal?.throwIfAborted();
    return unavailable();
  });
  await assert.rejects(fetchWithRetry(url, { signal: a.signal }, { signal: b.signal, retries: 0 }), e => e === reason);
  await assert.rejects(fetchWithRetry(url, { signal: a.signal }, immediate), e => e === reason);
  b.abort(reason);
  await assert.rejects(fetchWithRetry(url, {}, { signal: b.signal }), e => e === reason);
  assert.equal(stub.mock.callCount(), 1);
});

test('an AbortError on the final attempt stays an AbortError', async t => {
  const failure = new DOMException('cancelled', 'AbortError');
  t.mock.method(globalThis, 'fetch', async () => { throw failure; });
  await assert.rejects(fetchWithRetry(url, {}, { retries: 0 }), e => e === failure);
});

test('backoff removes listeners on wake and on cancellation', async t => {
  const caller = new AbortController();
  const { signal } = caller;
  const stub = t.mock.method(globalThis, 'fetch', async () => unavailable());
  await fetchWithRetry(url, { signal }, { ...immediate, retries: 1 });
  assert.equal(getEventListeners(signal, 'abort').length, 0);
  const pending = fetchWithRetry(url, {}, { signal, baseDelayMs: 5000 });
  await Promise.resolve();
  assert.equal(getEventListeners(signal, 'abort').length, 1);
  caller.abort('stopped');
  await assert.rejects(pending, e => e === 'stopped');
  assert.equal(getEventListeners(signal, 'abort').length, 0);
  assert.equal(stub.mock.callCount(), 3);
});

test('discarded bodies are cancelled even when cleanup never resolves', { timeout: 2000 }, async t => {
  let cancelled = false;
  const first = new Response(new ReadableStream({
    cancel() { cancelled = true; return new Promise<void>(() => {}); },
  }), { status: 503 });
  t.mock.method(globalThis, 'fetch', async () => cancelled ? new Response('ok') : first);
  assert.equal(await (await fetchWithRetry(url, {}, immediate)).text(), 'ok');
  assert.ok(cancelled);
});

test('server delay beyond budget hands back the untouched response', async t => {
  const stub = t.mock.method(globalThis, 'fetch', async () =>
    new Response('later', { status: 429, headers: { 'Retry-After': '60' } }));
  const response = await fetchWithRetry(url, {}, { maxDelayMs: 2 });
  assert.equal(stub.mock.callCount(), 1);
  assert.equal(await response.text(), 'later');
});

test('server delays use seconds or HTTP dates and malformed values fall back to capped jitter', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.UTC(2025, 0, 1) });
  t.mock.method(Math, 'random', () => 0);
  let header = '';
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => ++calls % 2
    ? new Response(null, { status: 503, headers: { 'Retry-After': header } })
    : new Response('ok'));
  for (const value of ['1', new Date(Date.now() + 2000).toUTCString(), '0.5', '-1', '1e3']) {
    header = value;
    const pending = fetchWithRetry(url, {}, { baseDelayMs: 400, maxDelayMs: 1000, jitter: 1 });
    await Promise.resolve();
    const delay = value === '1' || value.endsWith('GMT') ? 1000 : 200;
    t.mock.timers.tick(delay - 1);
    await Promise.resolve();
    assert.equal(calls % 2, 1);
    t.mock.timers.tick(1);
    assert.equal((await pending).status, 200);
  }
});

test('invalid budgets fail before any request and timeouts use a typed error', async t => {
  const stub = t.mock.method(globalThis, 'fetch', async () => new Response());
  for (const opts of [{ retries: Infinity }, { retries: -1 }, { retries: 1.2 }, { jitter: NaN },
    { maxDelayMs: 2 ** 31 }, { baseDelayMs: -1 }]) {
    await assert.rejects(fetchWithRetry(url, {}, opts), RangeError);
  }
  assert.equal(stub.mock.callCount(), 0);
  for (const ms of [0, NaN, Infinity, 2 ** 31]) assert.throws(() => withTimeout(Promise.resolve(), ms), RangeError);
  assert.equal(await withTimeout(Promise.resolve(42), 500), 42);
  await assert.rejects(withTimeout(Promise.reject(new TypeError('failed')), 500), TypeError);
  await assert.rejects(withTimeout(new Promise<void>(() => {}), 2), TimeoutError);
});

test('named breakers open on consecutive failures and allow one recovery probe', async () => {
  const cb = circuitBreaker('single', { failureThreshold: 2, cooldownMs: 0 });
  assert.equal(circuitBreaker('single'), cb);
  await cb.execute(async () => unavailable());
  assert.equal(cb.state, 'CLOSED');
  await assert.rejects(cb.execute(async () => { throw new TypeError('offline'); }), TypeError);
  assert.equal(cb.state, 'OPEN');
  const probe = Promise.withResolvers<Response>();
  const pending = cb.execute(() => probe.promise);
  assert.equal(cb.state, 'HALF_OPEN');
  await assert.rejects(cb.execute(async () => new Response()), CircuitOpenError);
  probe.resolve(unavailable());
  await pending;
  assert.equal(cb.state, 'OPEN');
  await cb.execute(async () => new Response());
  assert.equal(cb.state, 'CLOSED');
});

test('stale results cannot close an open circuit or undo a reset', async () => {
  const cb = circuitBreaker('overlap', { failureThreshold: 1, isFailure: res => res.status === 400 });
  const old = Promise.withResolvers<Response>();
  const pending = cb.execute(() => old.promise);
  await cb.execute(async () => new Response(null, { status: 400 }));
  old.resolve(new Response());
  await pending;
  await assert.rejects(cb.execute(async () => new Response()), CircuitOpenError);
  cb.reset();
  const fail = Promise.withResolvers<Response>();
  const stale = cb.execute(() => fail.promise);
  cb.reset();
  fail.resolve(new Response(null, { status: 400 }));
  await stale;
  assert.equal(cb.state, 'CLOSED');
  assert.throws(() => circuitBreaker('bad', { failureThreshold: 0 }), RangeError);
  assert.throws(() => circuitBreaker('delay', { cooldownMs: NaN }), RangeError);
});

test('retry decisions use the original request options and bound jitter on network errors', async t => {
  const init: RequestInit = { method: 'GET' };
  const methods: (string | undefined)[] = [];
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(Math, 'random', () => 0.99);
  t.mock.method(globalThis, 'fetch', async (_input: unknown, attempt: RequestInit) => {
    methods.push(attempt.method);
    if (methods.length === 1) throw new TypeError('offline');
    return new Response();
  });
  const pending = fetchWithRetry(url, init, { baseDelayMs: 1000, maxDelayMs: 1000, jitter: 1 });
  init.method = 'POST';
  await Promise.resolve();
  t.mock.timers.tick(999);
  await Promise.resolve();
  assert.deepEqual(methods, ['GET']);
  t.mock.timers.tick(1);
  await pending;
  assert.deepEqual(methods, ['GET', 'GET']);
});

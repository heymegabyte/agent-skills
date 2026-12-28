import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { createProviderReadiness } from '../bin/provider-readiness.ts';
import { createLocalDeepSeekReadiness } from '../bin/local-deepseek-readiness.ts';

const provider = 'opencode-deepseek';
const start = Date.parse('2026-01-01T00:00:00Z');

test('shared probes isolate concurrent receipts, cached failures and later retries', async () => {
  let now = start;
  let probes = 0;
  const check = createProviderReadiness({
    [provider]: async () => ++probes === 1 ? { status: 429, retryAfter: '5' } : { status: 204 },
  }, () => now);
  const [first, second] = await Promise.all([check(provider), check(provider)]);
  assert.equal(probes, 1);
  const expected = { ...second };
  Object.assign(first, { ok: true, retryAt: '', throttled: false });
  assert.deepEqual(second, expected);
  second.ok = true;
  const cached = await check(provider);
  assert.deepEqual(cached, expected);
  cached.ok = true;
  now += 4999;
  assert.deepEqual(await check(provider), expected);
  assert.deepEqual(await check('codex'), { ok: true });
  now++;
  assert.deepEqual(await check(provider), { ok: true });
  assert.equal(probes, 2);
});

test('invalid statuses never admit work or echo untrusted observations', async () => {
  for (const status of [200.5, NaN, Infinity, 0, 99, 600, '200', 'private-marker', null]) {
    const check = createProviderReadiness({ [provider]: async () => ({ status: status as number }) });
    const result = await check(provider);
    assert.equal(result.ok, false);
    assert.doesNotMatch(JSON.stringify(result), /private-marker/);
  }
});

test('valid HTTP retry formats are interpreted in UTC, including obsolete dates', async () => {
  for (const retryAfter of [' 005\t', 'Thu, 01 Jan 2026 00:00:05 GMT', 'Thursday, 01-Jan-26 00:00:05 GMT', 'Thu Jan  1 00:00:05 2026', 'Thu Jan 01 00:00:05 2026']) {
    const check = createProviderReadiness({ [provider]: async () => ({ status: 429, retryAfter }) }, () => start);
    assert.equal((await check(provider)).retryAt, '2026-01-01T00:00:05.000Z', retryAfter);
  }
  const later = createProviderReadiness({
    [provider]: async () => ({ status: 429, retryAfter: 'Tuesday, 01-Jan-75 00:00:00 GMT' }),
  }, () => start);
  assert.equal((await later(provider)).retryAt, '2075-01-01T00:00:00.000Z');
});

test('malformed, expired and overflowing retries never poison the cache', async () => {
  for (const retryAfter of [undefined, '', '0', '-1', '1.5', '2099-01-01', '5\n', '1e6', '9'.repeat(500),
    'Thu, 01 Jan 2026 00:00:00 GMT', 'Fri, 01 Jan 2026 00:00:05 GMT', 'Mon, 30 Feb 2026 00:00:00 GMT',
    'Thu, 01 Jan 2026 24:00:00 GMT', 'Thu, 01 Jan 2026 00:00:05 PST', 'Wednesday, 01-Jan-76 00:00:01 GMT']) {
    let calls = 0;
    const check = createProviderReadiness({
      [provider]: async () => ++calls === 1 ? { status: 429, retryAfter } : { status: 200 },
    }, () => start);
    const rejected = await check(provider);
    assert.equal(rejected.throttled, true);
    assert.equal(rejected.retryAt, undefined, retryAfter);
    assert.equal((await check(provider)).ok, true);
  }
});

test('a dated 503 waits without authorizing throttled fallback', async () => {
  let calls = 0;
  let now = start;
  const check = createProviderReadiness({
    [provider]: async () => ++calls === 1 ? { status: 503, retryAfter: '2' } : { status: 200 },
  }, () => now);
  assert.equal((await check(provider)).retryAt, '2026-01-01T00:00:02.000Z');
  const rejected = await check(provider);
  assert.equal(rejected.ok, false);
  assert.ok(!rejected.throttled);
  assert.equal(calls, 1);
  now += 2000;
  assert.equal((await check(provider)).ok, true);
});

test('a failed probe is shared only while pending', async () => {
  let calls = 0;
  const check = createProviderReadiness({ [provider]: async () => {
    if (++calls === 1) throw new Error('offline');
    return { status: 200 };
  } });
  const results = await Promise.allSettled([check(provider), check(provider)]);
  assert.ok(results.every((result) => result.status === 'rejected'));
  assert.equal((await check(provider)).ok, true);
  assert.equal(calls, 2);
});

function fixture(t: TestContext, body: string) {
  const root = mkdtempSync(join(tmpdir(), 'readiness-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const curlExecutable = join(root, 'curl');
  writeFileSync(curlExecutable, '#!/usr/bin/env node\n' + body, { mode: 0o700 });
  return { curlExecutable, resolveCredential: () => 'fixture-token' };
}

test('curl receives the brokered header only on stdin and shares a throttled probe', async (t) => {
  const config = fixture(t, `
    const args = process.argv.slice(2);
    const input = require('node:fs').readFileSync(0, 'utf8');
    if (args.join(' ').includes('fixture-token') || args[0] !== '--disable' ||
        input !== 'header = "Authorization: Bearer fixture-token"\\n') process.exit(3);
    process.stdout.write('429\\n60');
  `);
  let calls = 0;
  const check = createLocalDeepSeekReadiness({ ...config, resolveCredential: () => { calls++; return config.resolveCredential(); } });
  const results = await Promise.all([check(provider), check(provider)]);
  assert.ok(results.every((result) => result.throttled && result.retryAt));
  assert.equal(calls, 1);
  assert.doesNotMatch(JSON.stringify(results), /fixture-token/);
});

test('malformed local replies and broker errors cannot disclose secrets', async (t) => {
  const config = fixture(t, "process.stdout.write('200\\n60\\nprivate-marker')");
  await assert.rejects(createLocalDeepSeekReadiness(config)(provider), /HTTP status/);
  await assert.rejects(createLocalDeepSeekReadiness({ ...config, resolveCredential: async () => {
    throw new Error('private-marker');
  } })(provider), /credential/);
  assert.throws(() => createLocalDeepSeekReadiness({ ...config, timeoutMs: 2 ** 31 }), /timeout/);
});

test('an empty retry header is valid and curl does not inherit unrelated host secrets', async (t) => {
  const previous = process.env.READINESS_TEST_PRIVATE;
  process.env.READINESS_TEST_PRIVATE = 'private-marker';
  t.after(() => {
    if (previous === undefined) delete process.env.READINESS_TEST_PRIVATE;
    else process.env.READINESS_TEST_PRIVATE = previous;
  });
  const config = fixture(t, `
    require('node:fs').readFileSync(0);
    if (process.env.READINESS_TEST_PRIVATE) process.exit(4);
    process.stdout.write('200\\n');
  `);
  assert.deepEqual(await createLocalDeepSeekReadiness(config)(provider), { ok: true });
});

test('a stalled child is terminated and process failure does not expose diagnostics', async (t) => {
  const stalled = fixture(t, "process.on('SIGTERM', () => {}); setInterval(() => {}, 1000);");
  const failing = fixture(t, "process.stderr.write('private-marker'); process.exit(2);");
  await assert.rejects(createLocalDeepSeekReadiness({ ...stalled, timeoutMs: 300 })(provider), /request failed/);
  await assert.rejects(createLocalDeepSeekReadiness(failing)(provider), /request failed/);
});

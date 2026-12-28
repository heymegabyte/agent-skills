// Run after check-mcp-builds to reuse its npm cache. No live server or provider is contacted.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const dir = mkdtempSync(join(tmpdir(), 'forge-web-'));
const options = { cwd: dir, stdio: 'inherit', timeout: 120_000 };
const realFetch = globalThis.fetch;
try {
  for (const file of ['package.json', 'package-lock.json']) {
    copyFileSync(join(root, 'mcp-servers/resend-mcp/mcp-server', file), join(dir, file));
  }
  execFileSync('npm', ['ci', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--include=dev'], options);
  const op = operationId => ({ operationId, responses: { 204: { description: 'Empty' } } });
  writeFileSync(join(dir, 'spec.json'), JSON.stringify({
    openapi: '3.1.1', info: { title: 'Fixture', version: '1' },
    servers: [{ url: 'https://provider.invalid' }],
    paths: { '/items': { get: op('listItems'), delete: op('archive') } },
  }));
  execFileSync(process.execPath, [join(root, 'bin/forge-skill-from-openapi.mjs'), 'spec.json', 'out',
    '--target=mcp-server', '--transport=http', '--harden'], options);
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'out/mcp-server'], options);
  const load = file => import(pathToFileURL(join(dir, 'out/mcp-server/dist', file)));
  const { default: worker } = await load('index.js');
  const { getRateLimit, McpRateLimiter } = await load('rate-limiter.js');
  assert.equal(getRateLimit('archive').limit, 5);
  const limiter = new McpRateLimiter();
  const limit = data => limiter.fetch(new Request('https://limiter.invalid', { method: 'POST', body: JSON.stringify(data) }));
  assert.equal((await limit({ limit: 0 })).status, 400);
  assert.equal((await limit({ limit: 1, windowMs: 60000 })).status, 200);
  assert.equal((await limit({ limit: 1, windowMs: 60000 })).status, 429);
  const calls = [];
  globalThis.fetch = async (url, init) => {
    assert.equal(url, 'https://provider.invalid/items');
    calls.push([init.method, init.headers.Authorization]);
    return new Response(null, { status: 204 });
  };
  const original = process.env.API_KEY;
  const env = { MCP_SECRET: 'fixture', API_KEY: 'first' };
  const call = (name, bindings, headers = {}, target = worker) => target.fetch(new Request('https://app.invalid/mcp', {
    method: 'POST',
    headers: { Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json',
      Authorization: 'Bearer fixture', ...headers },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: {} } }),
  }), bindings);
  assert.equal((await call('listItems', {})).status, 503);
  assert.equal((await call('listItems', { ...env, MCP_SECRET: ' ' })).status, 503);
  assert.equal((await call('listItems', env, { Origin: 'https://other.invalid' })).status, 403);
  assert.equal((await call('listItems', env, { Authorization: 'Bearer wrong' })).status, 401);
  const missing = await (await call('private-marker', env)).json();
  assert.equal(missing.error.code, -32602);
  assert.ok(!('result' in missing));
  assert.doesNotMatch(JSON.stringify(missing), /private-marker/);
  assert.equal(calls.length, 0);
  const blocked = await (await call('archive', { ...env, ALLOW_DESTRUCTIVE: 'false' })).json();
  assert.equal(blocked.result.isError, true);
  assert.equal(JSON.parse(blocked.result.content[0].text).code, 'DESTRUCTIVE_BLOCKED');
  assert.equal(calls.length, 0);
  const results = await Promise.all([
    call('listItems', env, { Origin: 'https://app.invalid' }),
    call('archive', { ...env, API_KEY: 'second', DESTRUCTIVE_ALLOWLIST: 'archive' }),
  ]);
  for (const response of results) {
    assert.equal(response.status, 200);
    const { result } = await response.json();
    assert.equal(result.isError, false);
    assert.deepEqual(JSON.parse(result.content[0].text), {});
  }
  assert.deepEqual(calls.sort(), [['DELETE', 'Bearer second'], ['GET', 'Bearer first']]);
  writeFileSync(join(dir, 'twilio.json'), JSON.stringify({
    openapi: '3.1.1', info: { title: 'Messaging', version: '1' },
    servers: [{ url: 'https://messaging.twilio.com' }],
    paths: { '/v1/Services': { get: op('listServices') } },
  }));
  execFileSync(process.execPath, [join(root, 'bin/forge-skill-from-openapi.mjs'), 'twilio.json', 'messaging',
    '--target=mcp-server', '--transport=http', '--harden'], options);
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'messaging/mcp-server'], options);
  const { default: messaging } = await import(pathToFileURL(join(dir, 'messaging/mcp-server/dist/index.js')));
  const upstream = [];
  globalThis.fetch = async (url, init) => {
    assert.equal(url, 'https://messaging.twilio.com/v1/Services');
    assert.equal(init.redirect, 'error');
    upstream.push(init.headers.Authorization);
    return Response.json({});
  };
  const sid = 'SK' + 'c'.repeat(32);
  const partial = { ...env, TWILIO_API_KEY_SID: sid };
  assert.equal((await call('listServices', partial, {}, messaging)).status, 503);
  for (const malformed of [
    { ...partial, TWILIO_API_KEY_SECRET: 42, TWILIO_ACCESS_TOKEN: 'fallback' },
    { ...env, TWILIO_ACCESS_TOKEN: 'fixture:bad' },
  ]) assert.equal((await call('listServices', malformed, {}, messaging)).status, 503);
  assert.equal(upstream.length, 0);
  await Promise.all([
    call('listServices', { ...partial, TWILIO_API_KEY_SECRET: 'synthetic' }, {}, messaging),
    call('listServices', { ...env, TWILIO_ACCESS_TOKEN: 'oauth' }, {}, messaging),
  ]);
  assert.deepEqual(upstream.sort(), ['Basic ' + btoa(sid + ':synthetic'), 'Bearer oauth']);
  assert.ok(process.env.API_KEY === original, 'The Worker changed process credentials');
  console.log('Worker dispatch, authorization, request isolation and rate limit checks passed');
} finally {
  globalThis.fetch = realFetch;
  rmSync(dir, { recursive: true, force: true });
}

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordingServer } from './recording-server.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const providers = ['bitwarden', 'github', 'openai', 'posthog', 'resend', 'square', 'stripe', 'twilio'];
const directory = name => join(root, 'mcp-servers', name + '-hardened-mcp', 'mcp-server');
const read = path => readFileSync(path, 'utf8');
const env = { MCP_STDIO_CALLS_PER_MINUTE: '1' };

test('rolling window releases one slot at a time and never extends on rejection', async () => {
  const { createCallBudget } = await import('../mcp-servers/github-hardened-mcp/mcp-server/src/rate-limiter.ts');
  for (const bad of ['', '0', '01', '1.5', '60001', '1e2', ' 1', '1\n', 'PRIVATE']) {
    assert.throws(() => createCallBudget(bad), error => /MCP_STDIO_CALLS_PER_MINUTE/.test(error.message) && !error.message.includes('PRIVATE'));
  }
  const disabled = createCallBudget(undefined, () => assert.fail('disabled clock'));
  assert.equal(disabled(), undefined);
  let now = 0;
  const admit = createCallBudget('2', () => now);
  assert.equal(admit(), undefined);
  now = 250;
  assert.equal(admit(), undefined);
  assert.equal(JSON.parse(admit().content[0].text).retryAfterMs, 59750);
  now = 59999.75;
  assert.equal(JSON.parse(admit().content[0].text).retryAfterMs, 1);
  now = 60000;
  assert.equal(admit(), undefined);
  assert.equal(JSON.parse(admit().content[0].text).retryAfterMs, 250);
  now = 60250;
  assert.equal(admit(), undefined);
  assert.equal(createCallBudget('60000')(), undefined);
});

for (const provider of providers) test(provider + ' enforces a single local budget across tools', async () => {
  const dir = directory(provider);
  const source = read(join(dir, 'src/index.ts'));
  const helper = await import(pathToFileURL(join(dir, 'src/rate-limiter.ts')));
  const server = recordingServer(source, helper, undefined, env);
  const { tools } = await server.list({});
  await assert.rejects(server.call({ params: { name: 'unknown' } }), { code: -32602 });
  const results = await Promise.all(tools.map(({ name }) => server.call({ params: { name, arguments: {} } })));
  assert.ok(results.length > 1);
  for (const result of results) {
    assert.equal(result.isError, true);
    const body = JSON.parse(result.content[0].text);
    assert.equal(body.code, 'LOCAL_RATE_LIMITED');
    assert.ok(Number.isInteger(body.retryAfterMs) && body.retryAfterMs > 0 && body.retryAfterMs <= 60000);
  }
  assert.equal(server.requests.length, 0);
  assert.equal((await server.list({})).tools.length, tools.length);
  assert.match(read(join(dir, '../README.md')), /MCP_STDIO_CALLS_PER_MINUTE/);
});

test('fresh hardened stdio output matches deployed modules and limits real dispatch', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'call-budget-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const spec = join(dir, 'input.json');
  writeFileSync(spec, JSON.stringify({ openapi: '3.1.1', info: { title: 'Test', version: '1' },
    servers: [{ url: 'https://example.invalid' }], paths: { '/ping': { get: { operationId: 'ping', responses: { 200: { description: 'OK' } } } } } }));
  execFileSync(process.execPath, [join(root, 'bin/forge-skill-from-openapi.mjs'), spec, join(dir, 'out'), '--target=mcp-server', '--harden']);
  const out = join(dir, 'out/mcp-server');
  const file = join(out, 'src/rate-limiter.ts');
  for (const provider of providers) assert.equal(read(join(directory(provider), 'src/rate-limiter.ts')), read(file));
  assert.match(read(join(out, 'README.md')), /MCP_STDIO_CALLS_PER_MINUTE/);
  const runtime = recordingServer(read(join(out, 'src/index.ts')), await import(pathToFileURL(file)), undefined, env);
  const request = { params: { name: 'ping', arguments: {} } };
  const [first, second] = await Promise.all([runtime.call(request), runtime.call(request)]);
  assert.ok(!first.isError);
  assert.equal(JSON.parse(second.content[0].text).code, 'LOCAL_RATE_LIMITED');
  assert.equal(runtime.requests.length, 1);
});

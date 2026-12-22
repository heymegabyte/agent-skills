import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { recordingServer } from './recording-server.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const invalid = ['', ' ', '.', '..', ' .. ', '\ud800'];
const env = { TWILIO_ACCESS_TOKEN: 'synthetic-only' };
const temp = t => {
  const dir = mkdtempSync(join(tmpdir(), 'path-guard-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

async function check(server, name, args, field) {
  for (const value of invalid) {
    const result = await server.call({ params: { name, arguments: { ...args, [field]: value } } });
    assert.equal(server.requests.length, 0, name);
    assert.equal(result.isError, true);
    assert.equal(JSON.parse(result.content[0].text).code, 'VALIDATION_ERROR');
  }
}

for (const server of ['twilio-mcp', 'twilio-hardened-mcp']) {
  test(server + ' validates each dynamic component before dispatch', async () => {
    const path = join(root, 'mcp-servers', server, 'mcp-server/src/index.ts');
    const runtime = recordingServer(readFileSync(path, 'utf8'), {}, undefined, env);
    await check(runtime, 'FetchAlphaSender', { Sid: 'one', ServiceSid: 'two' }, 'Sid');
    await check(runtime, 'FetchAlphaSender', { Sid: 'one', ServiceSid: 'two' }, 'ServiceSid');
    await check(runtime, 'UpdateService', { Sid: 'service', FriendlyName: 'fixture' }, 'Sid');
    const request = await runtime.send('FetchService', { Sid: 'a/b%.' });
    assert.equal(new URL(request.url).pathname, '/v1/Services/a%2Fb%25.');
  });
}

function compile(dir, out) {
  execFileSync('tsc', ['--strict', '--target', 'es2022', '--module', 'commonjs', '--outDir', out,
    'client.ts', 'types.ts'], { cwd: dir });
  return createRequire(join(out, 'fixture.cjs'))('./client.js');
}

test('typed Twilio client keeps invalid identifiers off the network', async t => {
  const { TwilioClient } = compile(join(root, 'skills/twilio'), temp(t));
  const client = new TwilioClient('synthetic-only');
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  for (const value of [...invalid, undefined, null]) {
    await assert.rejects(client.FetchService(value), /Invalid path parameter/);
  }
  assert.equal(fetch.mock.calls.length, 0);
  await client.FetchService('a/b%.');
  assert.equal(fetch.mock.calls[0].arguments[0], 'https://messaging.twilio.com/v1/Services/a%2Fb%25.');
});

test('freshly forged adapters validate repeated path parameters and leave queries untouched', async t => {
  const dir = temp(t);
  const input = join(dir, 'spec.json');
  const out = join(dir, 'typed');
  writeFileSync(input, JSON.stringify({
    openapi: '3.1.0', info: { title: 'Example', version: '1' }, servers: [{ url: 'https://fixture.invalid' }],
    paths: { '/items/{String}/{TypeError}/{String}': { get: { operationId: 'getItem', parameters: [
      { name: 'String', in: 'path', required: true, schema: { type: 'string' } },
      { name: 'TypeError', in: 'path', required: true, schema: { type: 'string' } },
      { name: 'q', in: 'query', schema: { type: 'string' } },
    ], responses: { 204: { description: 'Empty' } } } } },
  }));
  const generate = (to, ...args) => execFileSync(process.execPath, [join(root, 'bin/forge-skill-from-openapi.mjs'), input, to, ...args]);
  generate(out);
  const { ExampleClient } = compile(out, out);
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  const client = new ExampleClient('synthetic-only');
  for (const value of invalid) await assert.rejects(client.getItem(value, 'two'), /Invalid path parameter/);
  assert.equal(fetch.mock.calls.length, 0);
  for (const transport of ['stdio', 'http']) {
    const dest = join(dir, transport);
    generate(dest, '--target=mcp-server', '--transport=' + transport);
    const source = readFileSync(join(dest, 'mcp-server/src/index.ts'), 'utf8');
    assert.match(source, /Invalid path parameter/);
    if (transport === 'stdio') {
      const runtime = recordingServer(source, {}, undefined, { API_KEY: 'fixture' });
      await check(runtime, 'getItem', { TypeError: 'two' }, 'String');
      const request = await runtime.send('getItem', { String: 'p/q', TypeError: 'two', q: '..' });
      assert.equal(request.url, 'https://fixture.invalid/items/p%2Fq/two/p%2Fq?q=..');
    }
  }
});

test('ListService carries both filters with pagination in both Twilio servers', async () => {
  const args = { FriendlyNameQuery: 'A & B', SenderSidQuery: 'PN' + 'a'.repeat(32), PageToken: 'x+y' };
  for (const server of ['twilio-mcp', 'twilio-hardened-mcp']) {
    const path = join(root, 'mcp-servers', server, 'mcp-server/src/index.ts');
    const runtime = recordingServer(readFileSync(path, 'utf8'), {}, undefined, env);
    const req = await runtime.send('ListService', args);
    assert.deepEqual(Object.fromEntries(new URL(req.url).searchParams), args);
    const listed = (await runtime.list()).tools.find(tool => tool.name === 'ListService');
    for (const key of Object.keys(args)) assert.equal(listed.inputSchema.properties[key].type, 'string');
  }
});

test('Messaging rejects non-string credentials and malformed bearer headers before dispatch', async t => {
  const { TwilioClient } = compile(join(root, 'skills/twilio'), temp(t));
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  const sid = 'SK' + 'a'.repeat(32);
  for (const credentials of [
    { keySid: [sid], keySecret: 'fixture' }, { keySid: sid, keySecret: 42 },
    { accessToken: ['synthetic'] }, 'private-marker:bad', 'a=b', '===', 'a,b', 'a\u0000b',
  ]) {
    await assert.rejects(new TwilioClient(credentials).ListService(), /Twilio/);
  }
  assert.equal(fetch.mock.calls.length, 0);
  const good = 'test._~+/a-b==';
  await new TwilioClient(good).ListService();
  assert.equal(fetch.mock.calls[0].arguments[1].headers.get('Authorization'), 'Bearer ' + good);
});

for (const name of ['twilio-mcp', 'twilio-hardened-mcp']) {
  test(name + ' rejects unusable bearer values without a fallback request', async () => {
    const source = readFileSync(join(root, 'mcp-servers', name, 'mcp-server/src/index.ts'), 'utf8');
    for (const token of ['a=b', 'private-marker:bad', '===', 'a,b']) {
      const server = recordingServer(source, {}, undefined, { TWILIO_ACCESS_TOKEN: token, API_KEY: 'fallback' });
      const result = await server.call({ params: { name: 'ListService', arguments: {} } });
      assert.equal(result.isError, true);
      assert.equal(server.requests.length, 0);
      assert.doesNotMatch(JSON.stringify(result), /private-marker|fallback/);
    }
  });
}

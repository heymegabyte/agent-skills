import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { CallToolResultSchema } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { createServer, SERVER_INFO } from '../src/index.js';

const exchange = z.object({
  method: z.enum(['GET', 'PATCH', 'POST', 'PUT', 'DELETE']),
  path: z.string().startsWith('/api/'),
  body: z.record(z.unknown()).optional(),
  status: z.number().int().min(200).max(599),
  reply: z.record(z.unknown()),
}).strict();
const fixture = z.object({
  id: z.string().trim().min(1),
  tool: z.string().trim().min(1),
  input: z.record(z.unknown()),
  requests: z.array(exchange),
  isError: z.boolean(),
  expected: z.record(z.unknown()).refine(value => Object.keys(value).length > 0),
}).strict();
const suite = z.object({
  server: z.literal(SERVER_INFO.name),
  tests: z.array(fixture).nonempty(),
}).strict();

function contains(actual: unknown, expected: unknown): void {
  if (!expected || typeof expected !== 'object' || Array.isArray(expected)) {
    assert.deepEqual(actual, expected);
    return;
  }
  assert.ok(actual && typeof actual === 'object' && !Array.isArray(actual));
  for (const [key, value] of Object.entries(expected)) {
    assert.ok(Object.hasOwn(actual, key), 'Missing field ' + key);
    contains((actual as Record<string, unknown>)[key], value);
  }
}

test('offline ProjectSites SDK evaluations', async t => {
  const dir = new URL('../../../evals/', import.meta.url);
  const files = readdirSync(dir).filter(name => name.endsWith('.json')).sort();
  assert.deepEqual(files, ['core.json', 'provisioning.json', 'sdk.json']);
  const cases = files.flatMap(name => suite.parse(JSON.parse(readFileSync(new URL(name, dir), 'utf8'))).tests);
  assert.equal(new Set(cases.map(c => c.id)).size, cases.length);

  const temp = mkdtempSync(join(tmpdir(), 'projectsites fixture '));
  const bin = join(temp, 'wrangler');
  const zip = join(temp, 'sample.zip');
  const config = join(temp, 'wrangler.toml');
  const original = process.env;
  const client = new Client({ name: 'offline-evals', version: '1' });
  const [local, peer] = InMemoryTransport.createLinkedPair();
  const history: unknown[] = [];
  let expected: z.infer<typeof exchange>[] = [];
  process.env = { PATH: '/usr/bin:/bin', HOME: temp, WRANGLER_BIN: bin,
    PROJECT_SITES_API_URL: 'https://sites.example.test', PROJECT_SITES_API_KEY: 'test-only' };
  t.after(async () => {
    process.env = original;
    rmSync(temp, { recursive: true, force: true });
    await client.close();
  });
  writeFileSync(zip, 'sample');
  writeFileSync(config, 'name = "fixture"\n');
  writeFileSync(bin, '#!' + process.execPath + '\n' + [
    'const args = process.argv.slice(2);',
    'if (args.includes("fixture-error")) { console.error("Fixture failure"); process.exitCode = 2; }',
    'else console.log(JSON.stringify(args));',
  ].join('\n'), { mode: 0o700 });

  const server = createServer({
    env: process.env,
    fetchImpl: async (url, init) => {
      const step = expected[history.length];
      const req = new Request(url, init);
      const item: Record<string, unknown> = { method: req.method, url: req.url };
      history.push(item);
      if (!step) throw new Error('Unexpected request');
      if (req.body && req.headers.get('content-type')?.startsWith('multipart/form-data')) {
        const form = await req.formData();
        const file = form.get('zip');
        assert.ok(file && typeof file !== 'string' && await file.text() === 'sample');
        item.body = { zip: file.name, dist_path: form.get('dist_path') };
      } else if (req.body) item.body = await req.json();
      return Response.json(step.reply, { status: step.status });
    },
  });
  await server.connect(peer);
  await client.connect(local);
  const { tools } = await client.listTools();
  assert.equal(client.getServerVersion()?.name, SERVER_INFO.name);
  assert.equal(tools.length, new Set(tools.map(tool => tool.name)).size);
  assert.deepEqual(new Set(cases.map(c => c.tool)), new Set(tools.map(tool => tool.name)));

  for (const c of cases) {
    await t.test(c.id, async () => {
      history.length = 0;
      expected = c.requests;
      const args = { ...c.input };
      if (c.tool === 'deploy_site') {
        args.zip_path = zip;
        delete args.chat_path;
      }
      if (c.tool === 'cf_attach_binding') args.config_path = config;
      const result = CallToolResultSchema.parse(await client.callTool({ name: c.tool, arguments: args }));
      assert.deepEqual(history, expected.map(({ method, path, body }) => ({
        method, url: 'https://sites.example.test' + path, ...(body && { body }),
      })));
      assert.equal(result.isError ?? false, c.isError);
      assert.equal(result.content.length, 1);
      const [part] = result.content;
      assert.ok(part?.type === 'text');
      contains(JSON.parse(part.text), c.expected);
      assert.equal(readFileSync(config, 'utf8'), 'name = "fixture"\n');
    });
  }
});

test('launch failures cross the SDK with recovery context and no raw exceptions', async t => {
  const client = new Client({ name: 'recovery', version: '1' });
  const [local, peer] = InMemoryTransport.createLinkedPair();
  const env: NodeJS.ProcessEnv = {};
  const calls: string[] = [];
  let workflow = () => Response.json({});
  const server = createServer({ env, fetchImpl: async (_, init) => {
    calls.push(init!.method!);
    return init?.method === 'POST' ? Response.json({ id: 's1' }) : workflow();
  } });
  t.after(() => client.close());
  await server.connect(peer);
  await client.connect(local);
  async function launch(code?: string) {
    calls.length = 0;
    const result = CallToolResultSchema.parse(await client.callTool({
      name: 'launch_site', arguments: { business_name: 'Fixture' },
    }));
    assert.equal(!!result.isError, !!code);
    const [part] = result.content;
    assert.ok(part?.type === 'text');
    assert.doesNotMatch(part.text, /private-marker/);
    const data = JSON.parse(part.text);
    assert.equal(data.code, code);
    assert.deepEqual(calls, code === 'NOT_CONFIGURED' ? [] : ['POST', 'GET']);
    if (code?.startsWith('WORKFLOW')) {
      assert.equal(data.detail.id, 's1');
      assert.deepEqual(data.detail.next, ['get_site_status']);
    }
    return data;
  }
  await launch('NOT_CONFIGURED');
  env.PROJECT_SITES_API_KEY = 'private-marker';
  await launch('WORKFLOW_UNVERIFIED');
  workflow = () => Response.json({ state: 'failed' });
  await launch('WORKFLOW_FAILED');
  workflow = () => Response.json({}, { status: 503 });
  assert.equal((await launch('WORKFLOW_UNVERIFIED')).detail.cause, 'HTTP_503');
  workflow = () => { throw new Error('private-marker'); };
  assert.equal((await launch('WORKFLOW_UNVERIFIED')).detail.cause, 'NETWORK');
  workflow = () => Response.json({ status: { state: 'complete' } });
  assert.match((await launch()).next[0], /deploy_site/);
});

test('launch binds native ProjectSites envelopes to the created site and reconciles uncertain writes', async t => {
  const client = new Client({ name: 'native-launch', version: '1' });
  const [local, peer] = InMemoryTransport.createLinkedPair();
  const calls: string[] = [];
  const created = { data: { id: 's1', status: 'draft' } };
  const complete = { site_id: 's1', workflow_available: true, instance_id: 's1-reset-2', workflow_status: 'complete', workflow_error: null };
  let creation = () => Response.json(created, { status: 201 });
  let workflow: unknown = { data: complete };
  const server = createServer({ env: { PROJECT_SITES_API_KEY: 'private-marker' }, fetchImpl: async (url, init) => {
    calls.push(init?.method + ' ' + new URL(String(url)).pathname);
    return init?.method === 'POST' ? creation() : Response.json(workflow);
  } });
  t.after(() => client.close());
  await server.connect(peer);
  await client.connect(local);
  async function launch(code?: string) {
    calls.length = 0;
    const result = CallToolResultSchema.parse(await client.callTool({
      name: 'launch_site', arguments: { business_name: 'Fixture', wait_ms: 0 },
    }));
    const [part] = result.content;
    assert.ok(part?.type === 'text');
    assert.doesNotMatch(part.text, /private-marker/);
    const data = JSON.parse(part.text);
    assert.equal(data.code, code);
    assert.equal(!!result.isError, !!code);
    assert.deepEqual(calls, code === 'CREATE_UNVERIFIED' ? ['POST /api/sites'] :
      ['POST /api/sites', 'GET /api/sites/s1/workflow']);
    if (code === 'CREATE_UNVERIFIED') assert.deepEqual(data.detail.next, ['list_sites']);
    else if (code) {
      assert.equal(data.detail.id, 's1');
      assert.deepEqual(data.detail.next, ['get_site_status']);
    }
    return data;
  }
  const result = await launch();
  assert.equal(result.id, 's1');
  assert.match(result.next[0], /deploy_site/);
  for (const workflow_status of ['queued', 'waitingForPause', 'running']) {
    workflow = { data: { ...complete, workflow_status } };
    assert.deepEqual((await launch()).next, ['get_site_status']);
  }
  workflow = { data: { ...complete, workflow_status: 'errored', workflow_error: 'private-marker' } };
  await launch('WORKFLOW_FAILED');
  for (workflow of [
    { data: { ...complete, site_id: 'other' } },
    { data: { ...complete, workflow_available: false } },
    { data: { ...complete, instance_id: null } },
    { data: { ...complete, workflow_status: null, site_status: 'published' } },
    { data: { ...complete, workflow_error: 'private-marker' } },
    { data: complete, state: 'failed' },
    { status: 'complete', state: 'failed' },
    { status: 'complete', site_id: 'other' },
  ]) await launch('WORKFLOW_UNVERIFIED');
  creation = () => Response.json({ ...created, id: 'other' });
  await launch('CREATE_UNVERIFIED');
  creation = () => { throw new Error('private-marker'); };
  assert.equal((await launch('CREATE_UNVERIFIED')).detail.cause, 'NETWORK');
});

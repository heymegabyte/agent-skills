import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';

// Replace fetch before loading the compiled adapter. No request leaves the child.
const mock = `
const timeout=AbortSignal.timeout.bind(AbortSignal);
AbortSignal.timeout=ms=>timeout(ms===30000?75:ms);
globalThis.fetch=async (url,init)=>{
 const u=new URL(url), search=u.searchParams.get('search');
 if(search==='multi') return new Response('é'.repeat(524289));
 if(search==='edge') return new Response('é'.repeat(524288));
 if(search==='bad') return new Response('private-marker',{status:503});
 if(search==='throw') throw new Error('private-marker');
 if(search==='slow') return new Response(new ReadableStream({start(controller){
   const timer=setTimeout(()=>controller.close(),400);
   init.signal.addEventListener('abort',()=>{clearTimeout(timer);controller.error(init.signal.reason)});
 }}));
 return Response.json({path:u.pathname,search:u.search,method:init.method,body:init.body?JSON.parse(init.body):null,
   configured:init.headers.Authorization==='Bearer fixture-private',redirect:init.redirect});
};`;

async function connect(t, override = {}) {
  const client = new Client({ name: 'offline-check', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [
      '--import',
      'data:text/javascript,' + encodeURIComponent(mock),
      fileURLToPath(new URL('../dist/index.js', import.meta.url)),
    ],
    stderr: 'pipe',
    env: {
      POSTHOG_HOST: 'https://example.invalid',
      POSTHOG_PROJECT_ID: 'project',
      POSTHOG_ENVIRONMENT_ID: 'environment',
      POSTHOG_PERSONAL_API_KEY: 'fixture-private',
      API_KEY: 'generic',
      ...override,
    },
  });
  t.after(() => client.close());
  await client.connect(transport);
  return client;
}
const call = (client, name, args = {}) => client.callTool({ name, arguments: args });
function failure(result, code) {
  assert.equal(result.isError, true);
  const text = result.content[0].text;
  assert.ok(!text.includes('private-marker') && !text.includes('fixture-private'));
  assert.equal(JSON.parse(text).code, code);
}
test('published schemas reject unknown fields and declare required arguments', async (t) => {
  const { tools } = await (await connect(t)).listTools();
  assert.equal(tools.length, 13);
  assert.ok(tools.every((tool) => tool.inputSchema.additionalProperties === false));
  assert.deepEqual(tools.find((tool) => tool.name === 'environments_query_create').inputSchema.required, [
    'query',
  ]);
});
test('insight body, partial flag update and credential precedence', async (t) => {
  const client = await connect(t);
  const query = { kind: 'TrendsQuery' };
  const result = await call(client, 'environments_insights_create', { name: 'Test', query, format: 'json' });
  assert.deepEqual(JSON.parse(result.content[0].text), {
    method: 'POST',
    path: '/api/environments/environment/insights/',
    search: '?format=json',
    body: { name: 'Test', query },
    configured: true,
    redirect: 'error',
  });
  const flag = JSON.parse(
    (await call(client, 'feature_flags_update', { id: 17, active: false })).content[0].text,
  );
  assert.equal(flag.method, 'PATCH');
  assert.deepEqual(flag.body, { active: false });
});
test('argument bytes count multibyte text before transport', async (t) => {
  failure(
    await call(await connect(t), 'feature_flags_list', { search: 'é'.repeat(32768) }),
    'ARGS_TOO_LARGE',
  );
});
test('full stream deadline and encoded response limits', async (t) => {
  const client = await connect(t);
  const fetch = (search) => call(client, 'feature_flags_list', { search });
  failure(await fetch('multi'), 'RESPONSE_TOO_LARGE');
  assert.equal(Buffer.byteLength((await fetch('edge')).content[0].text), 1048576);
  failure(await fetch('slow'), 'TIMEOUT');
});
test('HTTP and transport failures suppress private text', async (t) => {
  const client = await connect(t);
  failure(await call(client, 'feature_flags_list', { search: 'bad' }), 'HTTP_ERROR');
  failure(await call(client, 'feature_flags_list', { search: 'throw' }), 'FETCH_ERROR');
});
test('invalid query, pagination and write arguments never reach fetch', async (t) => {
  const client = await connect(t);
  for (const [name, input] of [
    ['environments_query_create', {}],
    ['feature_flags_update', { id: 2 }],
    ['feature_flags_retrieve', { id: 0 }],
    ['feature_flags_create', {}],
    ['environments_events_list', { offset: -1 }],
    ['feature_flags_list', { limit: 0 }],
    ['cohorts_create', { name: '  ' }],
    ['experiments_create', {}],
    ['feature_flags_list', { 'private-marker': true }],
  ]) {
    failure(await call(client, name, input), 'INVALID_ARGUMENTS');
  }
});
test('unsafe origins and absent scopes or credentials fail closed', async (t) => {
  for (const env of [
    { POSTHOG_HOST: 'https://user:private-marker@example.invalid' },
    { POSTHOG_HOST: 'http://example.invalid' },
    { POSTHOG_PROJECT_ID: '..' },
    { POSTHOG_PROJECT_ID: '' },
    { POSTHOG_PERSONAL_API_KEY: '', POSTHOG_API_KEY: '', API_KEY: '' },
  ]) {
    failure(await call(await connect(t, env), 'feature_flags_list'), 'CONFIGURATION_ERROR');
  }
});
test('every advertised tool uses its expected scope and method', async (t) => {
  const client = await connect(t);
  const cases = [
    ['environments_dashboards_list', 'GET', 'dashboards', {}],
    ['environments_events_list', 'GET', 'events', {}],
    ['environments_insights_list', 'GET', 'insights', {}],
    ['environments_insights_create', 'POST', 'insights', { query: { kind: 'TrendsQuery' } }],
    ['environments_persons_list', 'GET', 'persons', {}],
    ['environments_query_create', 'POST', 'query', { query: { kind: 'HogQLQuery', query: 'SELECT 1' } }],
    ['cohorts_create', 'POST', 'cohorts', { name: 'Fixture' }],
    ['experiments_list', 'GET', 'experiments', {}],
    ['experiments_create', 'POST', 'experiments', { name: 'Fixture', feature_flag_key: 'fixture' }],
    ['feature_flags_list', 'GET', 'feature_flags', {}],
    ['feature_flags_create', 'POST', 'feature_flags', { key: 'fixture' }],
    ['feature_flags_retrieve', 'GET', 'feature_flags/1', { id: 1 }],
    ['feature_flags_update', 'PATCH', 'feature_flags/1', { id: 1, active: false }],
  ];
  assert.deepEqual(
    (await client.listTools()).tools.map((tool) => tool.name),
    cases.map(([name]) => name),
  );
  for (const [name, method, path, input] of cases) {
    const result = JSON.parse((await call(client, name, input)).content[0].text);
    assert.equal(result.method, method, name);
    assert.equal(
      result.path,
      '/api/' +
        (name.startsWith('environments_') ? 'environments/environment/' : 'projects/project/') +
        path +
        '/',
      name,
    );
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const request = (id, method, params = {}) => ({ jsonrpc: '2.0', id, method, params });
const init = (protocolVersion = '2025-11-25') =>
  request(0, 'initialize', {
    protocolVersion,
    capabilities: {},
    clientInfo: { name: 'fixture', version: '1' },
  });
const ready = request(undefined, 'notifications/initialized');
const meta = (version = '2026-07-28') => ({
  'io.modelcontextprotocol/protocolVersion': version,
  'io.modelcontextprotocol/clientCapabilities': {},
});
function run(t, frames, server = 'supabase-mcp') {
  const home = mkdtempSync(join(tmpdir(), 'stdio-fixture-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    ['mcp-servers/paperclip-mcp-stdio-runner.mjs', server],
    {
      env: { HOME: home, PATH: home },
      encoding: 'utf8',
      timeout: 5000,
      input: frames.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join('\r\n') + '\n',
    },
  );
  assert.equal(status, 0, stderr);
  return stdout
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
}
test('legacy clients must finish initialization', (t) => {
  const rows = run(t, [
    request(1, 'tools/list'),
    init('unknown'),
    request(2, 'tools/list'),
    ready,
    request(3, 'tools/list'),
    request(4, 'ping'),
    init(),
  ]);
  assert.equal(rows[0].error.code, -32602);
  assert.equal(rows[1].result.protocolVersion, '2025-11-25');
  assert.equal(rows[2].error.code, -32602);
  assert.equal(rows[3].result.tools[0].name, 'supabase_health');
  assert.deepEqual(rows[4].result, {});
  assert.ok(rows[5].error);
});
test('modern discovery does not establish implicit session state', (t) => {
  const rows = run(t, [
    request('d', 'server/discover', { _meta: meta() }),
    request(1, 'tools/list'),
    request(2, 'tools/list', { _meta: meta('1900-01-01') }),
    request(3, 'tools/list', {
      _meta: { 'io.modelcontextprotocol/protocolVersion': '2026-07-28' },
    }),
    request(4, 'tools/list', { _meta: meta() }),
  ]);
  for (const index of [0, 4]) {
    assert.equal(rows[index].result.resultType, 'complete');
    assert.equal(rows[index].result.cacheScope, 'private');
    assert.equal(rows[index].result.ttlMs, 0);
  }
  assert.equal(rows[0].result.supportedVersions[0], '2026-07-28');
  assert.equal(rows[0].result._meta['io.modelcontextprotocol/serverInfo'].name, 'supabase-mcp');
  assert.deepEqual(
    rows.slice(1, 4).map((r) => r.error.code),
    [-32602, -32022, -32602],
  );
  assert.equal(rows[4].result.tools.length, 1);
});
test('malformed frames and notifications never invoke tools', (t) => {
  const frames = [
    '{',
    null,
    [],
    { id: 2, method: 'ping' },
    request(null, 'ping'),
    request(undefined, 'tools/call'),
    init(),
    ready,
    request(1, 'unknown'),
    request(2, 'tools/call', { name: 'unknown' }),
    request(3, 'tools/call', { name: 'supabase_health', arguments: [] }),
  ];
  const replies = run(t, frames);
  assert.deepEqual(
    replies.map((x) => x.error?.code),
    [-32700, -32600, -32600, -32600, -32600, undefined, -32601, -32602, -32602],
  );
});
test('declared nested counters reject extras, missing counts and negative values before dispatch', (t) => {
  const valid = { eligible_bash_tool_events: 1, filtered_bash_tool_events: 1 };
  const frames = [{ ...valid, path: 'extra' }, {}, { ...valid, filtered_bash_tool_events: -1 }].map(
    (rtk, id) =>
      request(id, 'tools/call', {
        _meta: meta(),
        name: 'langfuse_trace_ingest',
        arguments: { name: 'fixture', rtk },
      }),
  );
  assert.deepEqual(
    run(t, frames, 'langfuse-mcp').map((x) => x.error.code),
    [-32602, -32602, -32602],
  );
});
test('adapters without service observations report unverified', (t) => {
  for (const name of ['supabase', 'supermemory', 'composio', 'mem0', 'shopify']) {
    const [reply] = run(
      t,
      [request(1, 'tools/call', { name: name + '_health', _meta: meta() })],
      name + '-mcp',
    );
    assert.equal(reply.result.isError, true);
    assert.equal(JSON.parse(reply.result.content[0].text).ok, false);
  }
});
test('every built-in tool schema is covered by the standalone validator', (t) => {
  function check(schema) {
    assert.ok(
      ['array', 'object', 'string', 'number', 'integer', 'boolean'].includes(schema.type),
      JSON.stringify(schema),
    );
    for (const k of Object.keys(schema))
      assert.ok(
        [
          'type',
          'properties',
          'required',
          'description',
          'items',
          'minimum',
          'enum',
          'additionalProperties',
          'default',
          'title',
        ].includes(k),
        k,
      );
    for (const key of schema.required ?? []) assert.ok(Object.hasOwn(schema.properties, key), key);
    for (const child of Object.values(schema.properties ?? {})) check(child);
    if (schema.items) check(schema.items);
  }
  for (const server of [
    'cloudflare',
    'sentry',
    'executor',
    'notion',
    'gmail',
    'supabase',
    'supermemory',
    'composio',
    'mem0',
    'shopify',
    'paperclip-control-plane',
    'langfuse',
    'posthog',
    'ga4-gtm',
    'theme-tools',
    'voicekit',
  ]) {
    const [reply] = run(t, [request(1, 'tools/list', { _meta: meta() })], server + '-mcp');
    const { tools } = reply.result;
    assert.ok(tools.length);
    assert.equal(new Set(tools.map((tool) => tool.name)).size, tools.length);
    for (const tool of tools) check(tool.inputSchema);
  }
});

import { syncWiki } from '../control-plane/wiki-sync.ts';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
test('wiki delivery rejects invalid peers and does not repeat ambiguous writes', async (t) => {
  const home = mkdtempSync(join(tmpdir(), 'wiki-fixture-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const runner = join(home, 'peer.mjs'),
    wiki = join(home, '.openclaw', 'wiki');
  mkdirSync(wiki, { recursive: true });
  const files = {
    wikiPath: join(wiki, 'PAPERCLIP-BACKLOG.md'),
    telemetryWikiPath: join(wiki, 'TELEMETRY-8-PILLAR.md'),
    themeToolsWikiPath: join(wiki, 'THEME-TOOLS-28-PACKAGES.md'),
  };
  const receipt = { ok: true, ...files, issuesSynced: 0 };
  const bodies = [
    '# Paperclip\n## Active Paperclip Engineering Backlog\n',
    '# Sovereign 8-Pillar Telemetry\ncontent',
    '# @theme.tools\ncontent',
  ];
  Object.values(files).forEach((file, i) => writeFileSync(file, bodies[i]));
  for (const mode of [
    'rpc',
    'version',
    'wrong-id',
    'malformed',
    'tool-error',
    'missing',
    'stale',
    'partial',
    'count',
    'late-change',
    'duplicate',
    'exit',
    'timeout',
  ]) {
    const marker = join(home, mode);
    writeFileSync(
      runner,
      `
 import {createInterface} from 'node:readline';
 import {appendFileSync,writeFileSync} from 'node:fs';
 const mode=${JSON.stringify(mode)},receipt=${JSON.stringify(receipt)},bodies=${JSON.stringify(bodies)};
 let ready=false;
 for await(const line of createInterface({input:process.stdin})){
 const {method,id,params}=JSON.parse(line);
 if(method==='initialize'){
 if(mode==='timeout')continue;
 if(mode==='malformed'){console.log('bad');continue;}
 if(mode==='rpc'){console.log(JSON.stringify({id,jsonrpc:'2.0',error:{code:-32602,message:'error'}}));continue;}
 console.log(JSON.stringify({jsonrpc:'2.0',id:mode==='wrong-id'?7:id,result:{protocolVersion:mode==='version'?'bad':params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'paperclip-control-plane-mcp',version:'1'}}}));
 }else if(method==='notifications/initialized')ready=true;
 else{
 if(!ready||params.name!=='paperclip_memory_wiki_sync')process.exit(9);
 appendFileSync(${JSON.stringify(marker)},'x');
 if(mode!=='stale') [receipt.wikiPath,receipt.telemetryWikiPath,receipt.themeToolsWikiPath].slice(0,mode==='partial'?2:3).forEach((file,i)=>writeFileSync(file,bodies[i]));
 if(mode==='count')receipt.issuesSynced=1;
 if(mode==='missing')delete receipt.wikiPath;
 const reply=JSON.stringify({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify(receipt)}],isError:mode==='tool-error'}});
 console.log(reply);
 if(mode==='duplicate')console.log(reply);
 if(mode==='exit')process.exitCode=1;
 if(mode==='late-change')process.on('exit',()=>writeFileSync(receipt.wikiPath,'incomplete'));
 }
 }`,
    );
    await assert.rejects(
      syncWiki(runner, home, mode === 'timeout' ? 300 : 4000),
      /unverified/,
      mode,
    );
    if (['rpc', 'version', 'wrong-id', 'malformed', 'timeout'].includes(mode))
      assert.equal(existsSync(marker), false, mode);
    else assert.equal(readFileSync(marker, 'utf8'), 'x', mode);
  }
});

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
      [schema.type].flat().every(type => ['array', 'object', 'string', 'number', 'integer', 'boolean'].includes(type)),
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

import { evaluateVoiceKitCreditRunway as estimate } from '../bin/lib/sovereign-8-pillar-agent-telemetry.ts';
test('missing usage remains unknown and thresholds precede rounding', () => {
  assert.equal(estimate().remainingUsd, null);
  assert.equal(estimate().alertStatus, 'unknown');
  assert.equal(estimate({ consumedUsd: 0 }).remainingUsd, 17000);
  assert.equal(estimate({ consumedUsd: 0 }).estimatedRemainingVoiceHours, null);
  assert.equal(
    estimate({ consumedUsd: 0, avgCostPerHourUsd: 2 }).estimatedRemainingVoiceHours,
    8500,
  );
  assert.equal(estimate({ consumedUsd: 13599.99 }).alertStatus, 'healthy');
  assert.equal(estimate({ consumedUsd: 13600 }).alertStatus, 'warning_80pct');
  assert.equal(estimate({ consumedUsd: 16150 }).alertStatus, 'critical_95pct');
  assert.equal(estimate({ consumedUsd: 18000 }).remainingUsd, 0);
  for (const input of [
    { totalGrantUsd: 0 },
    { consumedUsd: -1 },
    { consumedUsd: NaN },
    { avgCostPerHourUsd: 0 },
    { avgCostPerHourUsd: Infinity },
  ]) {
    assert.throws(() => estimate(input));
  }
});
function preview(t, server, name, args = {}) {
  const [reply] = run(
    t,
    [request(1, 'tools/call', { name, arguments: args, _meta: meta() })],
    server,
  );
  if (reply.error || reply.result.isError) return null;
  return JSON.parse(reply.result.content[0].text);
}
test('voice plans cannot certify a balance, synthesis or deployment', (t) => {
  const balance = preview(t, 'voicekit-mcp', 'voicekit_credits_status');
  assert.equal(balance.remainingUsd, null);
  assert.equal(balance.balanceVerified, false);
  for (const [tool, args] of [
    ['voicekit_synthesize_speech', { text: 'private-text' }],
    ['voicekit_create_podcast_conversation', { briefMarkdown: 'private-text' }],
    ['voicekit_deploy_voice_agent', { agentName: 'fixture' }],
  ]) {
    const result = preview(t, 'voicekit-mcp', tool, args);
    assert.equal(result.delivered, false);
    assert.equal(result.modeOfOperation, 'preview');
    assert.ok(!JSON.stringify(result).includes('private-text'));
  }
});
test('GA4 previews preserve valid names, reject malformed fields and never send', (t) => {
  const build = (args) => preview(t, 'ga4-gtm-mcp', 'ga4_send_measurement_event', args);
  const eventName = 'test_event';
  const result = build({ eventName, sessionId: '123' });
  assert.equal(result.delivered, false);
  assert.equal(result.payload.events[0].name, eventName);
  assert.equal(result.payload.events[0].params.session_id, 123);
  assert.ok(!('session_id' in build({ eventName }).payload.events[0].params));
  for (const args of [
    { eventName: '1bad' },
    { eventName: 'bad value' },
    { eventName: 'a'.repeat(41) },
    { eventName, sessionId: 'bad' },
    { eventName, params: { session_id: 'override' } },
    { eventName, params: { a: 'a'.repeat(101) } },
    { eventName, params: Object.fromEntries(Array.from({ length: 26 }, (_, i) => ['k' + i, i])) },
  ])
    assert.equal(build(args), null);
});

import { buildGa4MeasurementProtocolPayload as buildEvent } from '../bin/lib/sovereign-8-pillar-agent-telemetry.ts';
test('the library and standalone GA4 builder agree on validated scalar events', (t) => {
  const input = {
    eventName: 'turn_complete',
    clientId: 'example',
    traceId: 'a'.repeat(32),
    sessionId: '345',
    params: { count: 2 },
  };
  const expected = preview(t, 'ga4-gtm-mcp', 'ga4_send_measurement_event', input);
  assert.deepEqual(expected.missingFields, []);
  assert.deepEqual(buildEvent(input), expected.payload);
  for (const invalid of [
    { eventName: '1bad' },
    { traceId: '0'.repeat(32) },
    { sessionId: '0' },
    { params: { session_id: 25 } },
    { params: { count: Infinity } },
    { params: { label: 'a'.repeat(101) } },
  ]) {
    assert.throws(() => buildEvent({ ...input, ...invalid }));
  }
});

import { buildGtmServerSideTaggingHeaders as taggingHeaders } from '../bin/lib/sovereign-8-pillar-agent-telemetry.ts';
test('tagging previews preserve supplied context without inventing a session', (t) => {
  const build = (args) => preview(t, 'ga4-gtm-mcp', 'gtm_build_server_preview_headers', args);
  const empty = build({});
  assert.deepEqual(empty.headers, {});
  assert.equal(empty.delivered, false);
  const traceparent = '00-' + 'a'.repeat(32) + '-' + 'b'.repeat(16) + '-01';
  const containerId = 'GTM-EXAMPLE';
  const valid = build({ traceparent, containerId });
  assert.deepEqual(valid.headers, taggingHeaders({ traceparent, containerConfigId: containerId }));
  assert.equal(valid.headers.traceparent, traceparent);
  assert.equal(valid.headers['x-gtm-server-preview'], undefined);
  for (const value of [
    traceparent.toUpperCase(),
    traceparent.replaceAll('a', '0'),
    traceparent.replaceAll('b', '0'),
    traceparent + '00',
    '',
  ]) {
    assert.equal(build({ traceparent: value }), null);
    assert.throws(() => taggingHeaders({ traceparent: value, containerConfigId: containerId }));
  }
  assert.equal(
    taggingHeaders({ traceparent, containerConfigId: containerId, previewHeader: 'example' })[
      'x-gtm-server-preview'
    ],
    'example',
  );
  assert.throws(() =>
    taggingHeaders({ traceparent, containerConfigId: containerId, previewHeader: '' }),
  );
  assert.equal(build({ containerId: ' ' }), null);
  assert.throws(() => taggingHeaders({ traceparent, containerConfigId: '' }));
});
test('consent switch combinations remain local previews', (t) => {
  for (const marketing of [false, true])
    for (const analytics of [false, true]) {
      const consent = preview(t, 'ga4-gtm-mcp', 'gtm_build_consent_mode_v2', {
        marketing,
        analytics,
      });
      assert.equal(consent.delivered, false);
      assert.equal(consent.modeOfOperation, 'preview');
      assert.equal(consent.analytics_storage, analytics ? 'granted' : 'denied');
      for (const field of ['ad_storage', 'ad_user_data', 'ad_personalization'])
        assert.equal(consent[field], marketing ? 'granted' : 'denied');
    }
});

for (const [server, tool, args] of [
  ['theme-tools-mcp', 'media_video_build_voicekit_tts_request', { text: 'fixture' }],
  ['theme-tools-mcp', 'theme_tools_voicekit_credits_runway', { consumedUsd: 50 }],
  ['voicekit-mcp', 'voicekit_credits_status', {}],
  ['voicekit-mcp', 'voicekit_synthesize_speech', { text: 'fixture' }],
]) {
  test(tool + ' recommends only VoiceKit and locally verified Piper', (t) => {
    const plan = preview(t, server, tool, args);
    assert.equal(plan.primaryProvider ?? plan.provider, 'voicekit');
    assert.doesNotMatch(JSON.stringify(plan), /melotts/i);
    const fallback = {
      provider: 'piper-local',
      model: 'en_US-lessac-high.onnx',
      requiresLocalVerification: true,
      availabilityVerified: false,
    };
    if (tool === 'media_video_build_voicekit_tts_request') {
      assert.deepEqual(plan.fallbackChain, [fallback]);
      assert.equal(plan.endpointVerified, false);
    } else {
      assert.deepEqual(plan.fallback, fallback);
    }
    if (tool.includes('credits')) {
      assert.deepEqual(plan.providerChain, ['voicekit', 'piper-local']);
      assert.equal(plan.balanceVerified, false);
      assert.equal(plan.remainingUsd, 'consumedUsd' in args ? 16950 : null);
    } else {
      assert.equal(plan.modeOfOperation, 'preview');
      assert.equal(plan.delivered, false);
    }
  });
}

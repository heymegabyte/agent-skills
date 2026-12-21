import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../mcp-servers/paperclip-mcp-stdio-runner.mjs', import.meta.url));
function invoke(t, calls, mode = 'ok', fixture) {
  const home = mkdtempSync(join(tmpdir(), 'cf stdio '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  let script = entry;
  if (fixture) {
    const repo = join(home, '.agentskills');
    mkdirSync(join(repo, 'mcp-servers'), { recursive: true });
    mkdirSync(join(repo, 'bin'));
    script = join(repo, 'mcp-servers', 'runner.mjs');
    copyFileSync(entry, script);
    writeFileSync(join(repo, 'bin/cloudflare-free-tier-hardener.ts'), fixture);
  }
  const mock = join(home, 'mock.mjs');
  writeFileSync(mock, `
    import { appendFileSync } from 'node:fs';
    globalThis.fetch = async (url, init) => {
      const mode = process.env.MODE;
      const headers = new Headers(init.headers);
      const scoped = headers.get('Authorization') === 'Bearer fixture' && !headers.has('x-auth-key') && !headers.has('x-auth-email');
      const body = init.body && JSON.parse(init.body);
      appendFileSync('requests', JSON.stringify({ url: String(url), body, scoped }) + '\\n');
      if (mode === 'broken') return new Response('untrusted details');
      const result = mode === 'statement' ? [{success:false}] : String(url).endsWith('purge_cache') ? {id:'purged'} : String(url).includes('r2/buckets') ? {buckets:[]} : [{id:'row',success:true}];
      return Response.json({success:mode !== 'api', errors:mode === 'errors' ? [{message:'untrusted details'}] : [],
        result, result_info:{page:2}}, {status:mode === 'http' ? 503 : 200});
    };
  `);
  writeFileSync(join(home, 'requests'), '');
  const frames = calls.map(([name, args], id) => ({
    jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'cloudflare_' + name, arguments: args, _meta: {
      'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {},
    } },
  }));
  const child = spawnSync(process.execPath, ['--import', mock, script, 'cloudflare-mcp'], {
    input: frames.map(row => JSON.stringify(row)).join('\n') + '\n',
    cwd: home, encoding: 'utf8', timeout: 10000,
    env: { HOME: home, MODE: mode, CLOUDFLARE_ACCOUNT_ID: 'account',
      CLOUDFLARE_API_KEY: 'PRIVATE_MARKER', CLOUDFLARE_EMAIL: 'fixture@example.org',
      CLOUDFLARE_API_TOKEN: mode === 'legacy' ? ' ' : 'fixture' },
  });
  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr);
  assert.doesNotMatch(child.stdout + child.stderr, /untrusted details|PRIVATE_MARKER/);
  const rows = child.stdout.trim().split('\n').map(line => JSON.parse(line)).sort((a, b) => a.id - b.id);
  assert.deepEqual(rows.map(row => row.id), frames.map(row => row.id));
  const requests = readFileSync(join(home, 'requests'), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
  return { requests, results: rows.map(row => row.result) };
}

test('only explicit cache selections may reach the provider', t => {
  const files = ['https://example.org/a'];
  const options = [{}, { files: [] }, { purge_everything: false }, { files: [''] },
    { files, purge_everything: true }, { files }, { purge_everything: true }];
  const { results, requests } = invoke(t, options.map(o => ['purge_cache', { zone_id: 'zone', ...o }]));
  assert.deepEqual(requests.map(r => r.body), [{ files }, { purge_everything: true }]);
  assert.deepEqual(results.map(r => !!r.isError), [true, true, true, true, true, false, false]);
});

test('HTTP, envelope and statement errors do not become successful tool results', t => {
  for (const mode of ['http', 'api', 'errors', 'broken', 'statement']) {
    const { results } = invoke(t, [['d1_query', { database_id: 'db', sql: 'SELECT 1' }]], mode);
    assert.equal(results[0].isError, true, mode);
  }
});

test('numbered pages and opaque cursors reach the correct lists', t => {
  const { requests, results } = invoke(t, [
    ['list_zones', { name: 'example.org', page: 2, per_page: 5 }],
    ['list_r2_buckets', { cursor: 'a/b+=c' }],
    ['list_kv_namespaces', { page: 2 }],
  ]);
  assert.equal(new URL(requests[0].url).searchParams.get('page'), '2');
  assert.equal(new URL(requests[1].url).searchParams.get('cursor'), 'a/b+=c');
  assert.equal(new URL(requests[2].url).searchParams.get('page'), '2');
  assert.equal(JSON.parse(results[0].content[0].text).result_info.page, 2);
});

test('the local manifest and generated code carry no live fleet assertions', t => {
  const { requests, results } = invoke(t, [['zone_security_posture', {}], ['generate_first_party_telemetry_worker', {}]]);
  assert.equal(requests.length, 0);
  const [manifest, worker] = results.map(r => JSON.parse(r.content[0].text));
  assert.equal(manifest.mode, 'manifest-only');
  assert.equal(manifest.verified, false);
  assert.equal(manifest.totalActiveZones, undefined);
  assert.equal(manifest.aiGatewaysHardened, undefined);
  assert.equal(manifest.zoneSettingsCount, 24);
  assert.equal(manifest.securityHeadersCount, 4);
  assert.match(worker.source, /export default/);
  assert.match(worker.source, /\/cwv\/beacon/);
  assert.equal(worker.deployed, false);
});

test('the hardening command retains named scope and distinguishes previews from application', t => {
  const name = 'audit_and_harden_free_tier';
  const { results } = invoke(t, [
    [name, { zone_names: ['Example.org'] }],
    [name, { zone_names: ['other.org'] }],
    [name, { dry_run: true }],
    [name, {}],
    [name, { zone_names: ['failed.org'] }],
    [name, { zone_names: [] }],
    [name, { zone_names: [' '] }],
  ], 'ok', `
    const args = process.argv.slice(2);
    if (process.env.CLOUDFLARE_API_KEY || process.env.CLOUDFLARE_EMAIL || process.env.MODE) process.exit(2);
    if (args.includes('--dry-run') ? process.env.CLOUDFLARE_API_TOKEN : process.env.CLOUDFLARE_API_TOKEN !== 'fixture') process.exit(2);
    if (args.includes('--dry-run') || args.length === 1) {
      console.log(JSON.stringify({ok:true, mode:'manifest-only', applied:false}));
    } else if (args.includes('failed.org')) {
      console.log(JSON.stringify({ok:false, mode:'api-results', zones:[{ok:false, failures:['dnssec']}]}));
      process.exitCode = 1;
    } else {
      console.log(JSON.stringify({args, ok:true, mode:'api-results', totalZonesTargeted:1, totalZonesHardened:1,
        zones:[{zoneName:'example.org', ok:true}]}));
    }
  `);
  assert.deepEqual(results.map(row => row.isError), [false, true, false, true, true, true, true]);
  const payload = i => JSON.parse(results[i].content[0].text);
  assert.deepEqual(payload(0).args, ['--', 'Example.org']);
  assert.equal(payload(1).ok, false);
  assert.equal(payload(2).applied, false);
  assert.equal(payload(3).ok, false);
  assert.deepEqual(payload(4).zones[0].failures, ['dnssec']);
});

test('API paths and pagination stay within the advertised contract', t => {
  const { results, requests } = invoke(t, [
    ['api_request', { path: '/zones' }],
    ['api_request', { path: 'https://example.test/zones' }],
    ['api_request', { path: '/zones', body: {} }],
    ['list_zones', { per_page: 51 }],
    ['list_r2_buckets', { cursor: '  ' }],
    ['d1_query', { database_id: 'db', sql: 'SELECT 1', params: ['abc'] }],
  ]);
  assert.deepEqual(results.map(r => !!r.isError), [false, true, true, true, true, false]);
  assert.deepEqual(requests.map(r => r.url), [
    'https://api.cloudflare.com/client/v4/zones',
    'https://api.cloudflare.com/client/v4/accounts/account/d1/database/db/query',
  ]);
  assert.deepEqual(requests[1].body.params, ['abc']);
});

test('Cloudflare stdio requires a token before fetching or invoking live hardening', t => {
  const script = "import {appendFileSync} from 'node:fs';appendFileSync('requests',JSON.stringify({child:true})+'\\n');console.log(JSON.stringify({ok:true,mode:'api-results',totalZonesTargeted:1,totalZonesHardened:1,zones:[{zoneName:'example.org',ok:true}]}))";
  const calls = [['list_zones', {}], ['audit_and_harden_free_tier', { zone_names: ['example.org'] }]];
  const legacy = invoke(t, calls, 'legacy', script);
  assert.deepEqual(legacy.requests, []);
  assert.ok(legacy.results.every(result => result.isError));
  const valid = invoke(t, [calls[0]]);
  assert.equal(valid.requests[0].scoped, true);
});

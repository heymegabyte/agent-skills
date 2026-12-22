import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, symlinkSync, mkdtempSync, realpathSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const source = readFileSync(new URL('../bin/cloudflare-free-tier-hardener.ts', import.meta.url), 'utf8');

// Each child receives its own fake API and report directory.
function run(t, scenario, ...args) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'zone-fixture-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  if (scenario.startsWith('file-')) {
    const dir = join(root, '.config/agent-fleet/secrets');
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const file = join(dir, 'CLOUDFLARE_API_TOKEN');
    if (scenario === 'file-link') {
      writeFileSync(join(root, 'outside'), 'fixture', { mode: 0o600 });
      symlinkSync(join(root, 'outside'), file);
    } else {
      writeFileSync(file, 'fixture', { mode: 0o600 });
      if (scenario === 'file-open') chmodSync(file, 0o644);
    }
  }
  const script = join(root, scenario === 'spaces' ? 'hardener test.ts' : 'hardener.ts');
  const code = scenario === 'budget' ? source.replace('windowBudget = 1_100', 'windowBudget = 10') : source;
  writeFileSync(script, code.replace('/tmp/cloudflare-free-tier-hardening-report.json', join(root, 'report.json')));
  const mock = join(root, 'mock.mjs');
  writeFileSync(mock, `
    import { appendFileSync } from 'node:fs';
    const scenario = process.env.SCENARIO;
    const rules = new Map();
    let now = 0;
    if (scenario === 'budget') {
      Object.defineProperty(globalThis, 'performance', { value: { now: () => now } });
      globalThis.setTimeout = (fn, delay) => { now += delay; queueMicrotask(fn); };
    }
    globalThis.fetch = async (url, init) => {
      const { pathname, searchParams } = new URL(url);
      const path = pathname.slice('/client/v4'.length);
      const headers = new Headers(init.headers);
      const scoped = headers.get('Authorization') === 'Bearer fixture' && !headers.has('x-auth-key') &&
        !headers.has('x-auth-email') && init.redirect === 'error';
      const method = init.method ?? 'GET';
      const body = init.body && JSON.parse(init.body);
      appendFileSync('calls', JSON.stringify({path, method, body, now, scoped}) + '\\n');
      const ok = (result, result_info) => Response.json({success:true, result, result_info});
      if (path === '/zones') {
        const page = Number(searchParams.get('page'));
        if (scenario === 'partial' && page === 2) return Response.json({success:false}, {status:403});
        const total = ['partial', 'long', 'repeat'].includes(scenario) ? 4 : 1;
        const id = scenario === 'repeat' ? '1' : String(page);
        return ok([{ id, name:'zone' + id + '.test', status:'active' }], {page, total_pages:total});
      }
      if (scenario === 'limited') return Response.json({success:false}, {status:429});
      if (path.startsWith('/accounts/')) {
        if (method === 'GET') return ok([{id:'demo'}], {page:1,total_pages:1});
        return scenario === 'gateway' ? ok({id:'demo'}) : ok(body);
      }
      if (path.includes('/phases/')) {
        if (scenario === 'denied') return Response.json({success:false}, {status:403});
        if (scenario === 'absent') return Response.json({success:false}, {status:404});
        const id = path.split('/').at(-2);
        const existing = [{id:'custom',description:'custom',action:'skip'}];
        if (scenario === 'conflict' && id === 'http_request_cache_settings') {
          existing.push({ description: '[Free-Cache-1] Bypass Edge Cache for Dynamic API, Auth, MCP, Webhook & Admin Routes' });
        }
        if (scenario.startsWith('legacy-cache') && id === 'http_request_cache_settings') {
          existing.push({
            description: '[Free-Cache-2] Aggressive Edge (30d) & Browser (1y) Cache for Immutable Hashed Static Assets',
            expression: 'ends_with(http.request.uri.path, ".webp")',
            action_parameters: { cache: true, browser_ttl: { mode: 'override_origin', default: 31536000 } },
          });
        }
        if (scenario === 'repeat-rules' || scenario === 'legacy-cache-duplicate') {
          const policy = await import('./hardener.ts');
          const list = {
            http_request_firewall_custom: policy.FREE_WAF_CUSTOM_RULES,
            http_ratelimit: policy.FREE_RATELIMIT_RULES,
            http_response_headers_transform: policy.FREE_SECURITY_HEADER_RULES,
            http_request_cache_settings: policy.FREE_CACHE_RULES,
            http_response_compression: policy.FREE_COMPRESSION_RULES,
            http_config_settings: policy.FREE_CONFIG_RULES,
          };
          existing.push(...list[id]);
        }
        rules.set(id, existing);
        return ok({id, rules:existing});
      }
      if (path.endsWith('/rulesets')) return ok(body);
      if (path.endsWith('/rules')) {
        const id = path.split('/').at(-2);
        rules.get(id).push(body);
        return ok(scenario === 'missing' ? {} : {id, rules:rules.get(id)});
      }
      if (path.endsWith('/dnssec') && scenario === 'pending') return ok({status:'pending'});
      if (path.endsWith('/bot_management') && scenario === 'transport') throw Error('private provider details');
      if (path.endsWith('/speed_brain') && scenario === 'bad-http') return Response.json({success:true,result:body},{status:500});
      if (path.includes('/settings/')) return ok({id:path.split('/').at(-1), ...body});
      return ok(body);
    };
  `);
  writeFileSync(join(root, 'calls'), '');
  const child = spawnSync(process.execPath, ['--import', mock, script, ...args], {
    cwd: root, timeout: 10000, encoding: 'utf8',
    env: { HOME: root, SCENARIO: scenario, CLOUDFLARE_ACCOUNT_ID: 'account',
      CLOUDFLARE_API_KEY: 'PRIVATE_MARKER', CLOUDFLARE_EMAIL: 'fixture@example.org',
      CLOUDFLARE_API_TOKEN: scenario === 'legacy' || scenario.startsWith('file-') ? ' ' : 'fixture' },
  });
  assert.ifError(child.error);
  assert.doesNotMatch(child.stdout + child.stderr, /private provider details|PRIVATE_MARKER/);
  const calls = readFileSync(join(root, 'calls'), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
  return { status: child.status, report: child.stdout && JSON.parse(child.stdout), calls };
}

test('dry runs and unknown switches never mutate the fleet', t => {
  for (const flag of ['--dry-run', '--typo']) {
    const result = run(t, 'normal', flag);
    assert.equal(result.calls.length, 0);
    assert.equal(result.status, flag === '--dry-run' ? 0 : 1);
  }
});

test('incomplete discovery or selection cannot start a write', t => {
  for (const mode of ['partial', 'repeat', 'normal']) {
    const { status, calls } = run(t, mode, 'zone1.test', 'zone4.test');
    assert.equal(status, 1);
    assert.ok(calls.every(c => c.method === 'GET'));
  }
});

test('fourth page selection retains custom rules and avoids account operations', t => {
  const { status, calls, report } = run(t, 'long', 'zone4.test');
  assert.equal(status, 0);
  assert.equal(report.totalZonesHardened, 1);
  assert.equal(report.zones[0].zoneName, 'zone4.test');
  assert.equal(report.wafConfiguredZones, 1);
  assert.ok(calls.every(c => c.path === '/zones' || c.path.startsWith('/zones/4/')));
  assert.ok(calls.some(c => c.path.endsWith('/rules') && c.method === 'POST'));
  assert.ok(!calls.some(c => c.path.includes('/phases/') && c.method === 'PUT'));
});

test('partial outcomes never earn full credit', t => {
  for (const mode of ['denied', 'missing', 'pending', 'transport', 'bad-http']) {
    const { status, report, calls } = run(t, mode, 'zone1.test');
    assert.equal(status, 1, mode);
    assert.equal(report.ok, false);
    assert.equal(report.totalZonesHardened, 0);
    if (mode === 'denied') assert.ok(!calls.some(c => c.path.includes('/rulesets') && c.method !== 'GET'));
  }
});

test('gateway results need field evidence and absent phases use creation', t => {
  const good = run(t, 'absent');
  assert.equal(good.status, 0);
  assert.equal(good.report.aiGatewaysHardened, 1);
  assert.equal(good.calls.filter(c => c.path.endsWith('/rulesets') && c.method === 'POST').length, 6);
  const bad = run(t, 'gateway');
  assert.equal(bad.status, 1);
  assert.equal(bad.report.aiGatewaysHardened, 0);
});

test('a rate limit halts further requests and remains visible in the report', t => {
  const result = run(t, 'limited', 'zone1.test');
  assert.equal(result.status, 1);
  assert.equal(result.report.limited, true);
  assert.equal(result.calls.length, 2);
});

test('managed cache paths are disjoint and respect origin freshness', t => {
  const { status, calls } = run(t, 'absent', 'zone1.test');
  assert.equal(status, 0);
  const phase = calls.find(c => c.body?.phase === 'http_request_cache_settings');
  const [bypass, assets] = phase.body.rules;
  assert.deepEqual(bypass.action_parameters, { cache: false });
  assert.equal(assets.expression, 'starts_with(http.request.uri.path, "/assets/")');
  assert.deepEqual(assets.action_parameters, {
    cache: true,
    edge_ttl: { mode: 'bypass_by_default' },
    browser_ttl: { mode: 'respect_origin' },
  });
  assert.ok(bypass.expression.includes('http.request.uri.path eq "/api"'));
  const prefixes = [...bypass.expression.matchAll(/starts_with\(http.request.uri.path, "([^"]+)"\)/g)].map(m => m[1]);
  for (const path of ['/api/private.webp', '/auth/photo.avif', '/admin/font.woff2', '/webhook/file.webp', '/mcp/icon.avif']) {
    assert.ok(prefixes.some(prefix => path.startsWith(prefix)), path);
    assert.ok(!path.startsWith('/assets/'), path);
  }
});

test('legacy cache settings need review even when the corrected pair exists', t => {
  for (const scenario of ['legacy-cache', 'legacy-cache-duplicate']) {
    const conflict = run(t, scenario, 'zone1.test');
    assert.equal(conflict.status, 1);
    assert.deepEqual(conflict.report.zones[0].failures, ['http_request_cache_settings']);
    assert.ok(!conflict.calls.some(c => c.path.endsWith('http_request_cache_settings/rules')));
  }
});

test('existing rules are retained and conflicting rules require review', t => {
  const repeat = run(t, 'repeat-rules', 'zone1.test');
  assert.equal(repeat.status, 0);
  assert.ok(repeat.calls.filter(c => c.path.includes('/rulesets')).every(c => c.method === 'GET'));
  const conflict = run(t, 'conflict', 'zone1.test');
  assert.equal(conflict.status, 1);
  assert.deepEqual(conflict.report.zones[0].failures, ['http_request_cache_settings']);
  assert.ok(!conflict.calls.some(c => c.path.endsWith('http_request_cache_settings/rules')));
});

test('a path containing spaces still invokes the CLI', t => {
  const preview = run(t, 'spaces', '--dry-run');
  assert.equal(preview.report.mode, 'manifest-only');
  assert.equal(preview.report.applied, false);
  assert.equal(preview.calls.length, 0);
});

test('the sliding window waits for capacity before issuing another write', t => {
  const { calls, status } = run(t, 'budget', 'zone1.test');
  assert.equal(status, 0);
  assert.ok(calls.length > 20);
  calls.forEach((call, index) => assert.equal(call.now, Math.floor(index / 10) * 300000));
});

test('legacy keys and unsafe files never authorize zone reads or writes', t => {
  for (const scenario of ['legacy', 'file-link', 'file-open']) {
    const result = run(t, scenario, 'zone1.test');
    assert.equal(result.calls.length, 0, scenario);
    assert.equal(result.status, 1);
    assert.equal(result.report.ok, false);
  }
  const preview = run(t, 'legacy', '--dry-run');
  assert.equal(preview.status, 0);
  assert.equal(preview.report.applied, false);
  assert.equal(preview.calls.length, 0);
});

test('only the scoped token is sent for environment and private file credentials', t => {
  for (const scenario of ['normal', 'file-private', 'denied']) {
    const result = run(t, scenario, 'zone1.test');
    assert.equal(result.status, scenario === 'denied' ? 1 : 0);
    assert.ok(result.calls.length > 0 && result.calls.every(call => call.scoped));
  }
});

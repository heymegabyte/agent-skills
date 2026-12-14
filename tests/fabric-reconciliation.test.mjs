import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/reconcile-cloudflare-agent-fabric.mjs', import.meta.url));
const config = JSON.parse(readFileSync(new URL('../config/cloudflare-agent-fabric.json', import.meta.url)));
const fixture = {
  ...config, gateways: [{ id: 'fixture', routes: ['fast'] }],
  aiSearch: { ...config.aiSearch, instances: ['agent-skills'] },
};

function run(t, mode, flags = ['--apply'], cfg = fixture) {
  const root = mkdtempSync(join(tmpdir(), 'fabric fixture '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, 'config.json'), JSON.stringify(cfg));
  writeFileSync(join(root, 'journal'), '');
  writeFileSync(join(root, 'mock.mjs'), `
    import { appendFileSync } from 'node:fs';
    const mode = process.env.MODE;
    const pageCount = 2;
    let graph;
    const item = { id: 'r1', name: 'fast', deployment: {version_id: 'v1'} };
    globalThis.fetch = async (url, init) => {
      const { pathname, searchParams } = new URL(url);
      const page = Number(searchParams.get('page') || 1);
      const body = init.body && JSON.parse(init.body);
      appendFileSync('journal', JSON.stringify({ pathname, page, method: init.method || 'GET', body }) + '\\n');
      const ok = result => Response.json({ success: true, result });
      if (mode === 'error') return Response.json({success:false, errors:['raw provider detail']}, {status:403});
      if (mode === 'malformed') return Response.json({result:[]});
      if (pathname.endsWith('/instances')) {
        if (body) return ok({id:mode === 'wrong' ? 'other' : body.id});
        if (mode === 'pages') return Response.json({success:true,result:[{id:page === 1?'other':'agent-skills'}],
          result_info:{page,per_page:20,total_pages:pageCount}});
        return ok(mode === 'wrong' ? [] : [{ id:'agent-skills' }]);
      }
      if (pathname.endsWith('/portals')) return ok([{id:'portal',hostname:mode === 'conflict'?'wrong.test':'mcp.test'}]);
      if (pathname.endsWith('/routes')) {
        if (body) { graph = body.elements; return ok({...item, elements: graph}); }
        if (mode === 'native') return Response.json({ success:true, data:{ routes:[], page:1, per_page:20 } });
        return ok(['same','drift','stale'].includes(mode) ? [item] : []);
      }
      if (pathname.endsWith('/versions')) { graph = body.elements; return ok({version_id:'v2'}); }
      if (pathname.endsWith('/deployments')) { if (mode !== 'stale') item.deployment.version_id = body.version_id; return ok(item); }
      if (!graph && mode === 'same') graph = JSON.parse(process.env.GRAPH);
      if (pathname.endsWith('/r1')) return ok({...item, elements: graph || []});
      if (pathname.includes('/versions/')) return ok({version_id:pathname.split('/').at(-1),elements:graph || []});
      throw new Error('unexpected operation');
    };
  `);
  const env = {
    HOME: root, MODE: mode, CLOUDFLARE_ACCOUNT_ID: 'example', CLOUDFLARE_API_TOKEN: 'offline',
    CF_MCP_PORTAL_HOSTNAME: 'mcp.test', CF_MCP_PORTAL_ID: 'portal',
    CF_ROUTE_FAST_PROVIDER: 'a', CF_ROUTE_FAST_MODEL: 'm',
    CF_ROUTE_FAST_FALLBACK_PROVIDER: 'b', CF_ROUTE_FAST_FALLBACK_MODEL: mode === 'missing' ? '' : 'n',
  };
  if (mode === 'full') {
    for (const spec of Object.values(config.routeModels)) {
      for (const ref of [spec.primary, spec.fallback]) {
        env[ref.providerEnv] = 'fixture';
        env[ref.modelEnv] = 'example';
      }
    }
  }
  if (mode === 'same') env.GRAPH = JSON.stringify(run(t, 'native').writes[0].body.elements);
  const child = spawnSync(process.execPath, ['--import', './mock.mjs', cli, '--config=config.json', ...flags], {
    env, cwd: root, timeout: 5000, encoding: 'utf8',
  });
  assert.ifError(child.error);
  assert.doesNotMatch(child.stderr + child.stdout, /raw provider detail/);
  const calls = readFileSync(join(root, 'journal'), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
  return { status: child.status, report: child.stdout && JSON.parse(child.stdout), calls, writes: calls.filter(c => c.method !== 'GET') };
}

test('native route envelope supports planning and confirmed creation', t => {
  const preview = run(t, 'native', []);
  assert.equal(preview.status, 0);
  assert.equal(preview.writes.length, 0);
  assert.equal(preview.report.changes.length, 1);
  const applied = run(t, 'native');
  assert.equal(applied.status, 0);
  assert.equal(applied.writes.length, 1);
  assert.equal(applied.writes[0].body.elements.length, 4);
});

test('an identical deployment is left untouched', t => {
  const result = run(t, 'same');
  assert.equal(result.status, 0);
  assert.equal(result.writes.length, 0);
  assert.deepEqual(result.report.changes, []);
});

test('deployment requires active version readback', t => {
  const result = run(t, 'drift');
  assert.equal(result.status, 0);
  assert.equal(result.writes.length, 2);
  assert.deepEqual(result.writes[1].body, {version_id:'v2'});
  const stale = run(t, 'stale');
  assert.equal(stale.status, 1);
  assert.ok(!stale.report.changes.some(line => line.startsWith('deployed')));
});

test('a missing fallback, conflicting portal or invalid response blocks writes', t => {
  for (const mode of ['missing', 'conflict', 'malformed', 'error']) {
    const result = run(t, mode);
    assert.equal(result.status, 1, mode);
    assert.equal(result.writes.length, 0, mode);
  }
});

test('search inventory includes later pages and rejects mismatched creation results', t => {
  const complete = run(t, 'pages');
  assert.equal(complete.status, 0);
  assert.equal(complete.writes.length, 1);
  const wrong = run(t, 'wrong');
  assert.equal(wrong.status, 1);
  assert.ok(!wrong.report.changes.some(line => line.startsWith('created AI Search')));
});

test('invalid arguments and duplicate targets fail before discovery', t => {
  for (const result of [run(t, 'native', ['--apply', '--typo']), run(t, 'native', [], {...fixture, gateways:fixture.gateways.concat(fixture.gateways)})]) {
    assert.equal(result.status, 1);
    assert.equal(result.calls.length, 0);
  }
});

test('the checked-in fabric plans all ten routes and eight search identities', t => {
  const result = run(t, 'full', [], config);
  assert.equal(result.status, 0);
  assert.equal(result.writes.length, 0);
  assert.equal(result.report.changes.filter(line => line.includes('dynamic/')).length, 10);
  assert.equal(result.report.changes.filter(line => line.includes('AI Search')).length, 7);
  assert.equal(result.report.unchanged.length, 2);
});

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import test from 'node:test';
import { readPlan, runChecks } from '../15-site-generation/_public-pages.mjs';
import { inspectPage } from '../15-site-generation/scan-assets.mjs';

const scripts = join(import.meta.dirname, '../15-site-generation');
const origin = 'https://example.invalid';

function fixture(t, paths) {
  const dir = mkdtempSync(join(tmpdir(), 'public pages '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'planned pages.json');
  writeFileSync(file, JSON.stringify(paths));
  return file;
}

async function run(file, ...args) {
  const proc = spawn(file.endsWith('.sh') ? 'bash' : process.execPath, [join(scripts, file), ...args],
    { timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  for (const stream of [proc.stdout, proc.stderr]) stream.on('data', data => { log += data; });
  const [code] = await once(proc, 'close');
  return { code, log };
}

async function serve(t, handler) {
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  return 'http://127.0.0.1:' + server.address().port;
}

test('both checks reject missing inputs without a browser or project checkout', async () => {
  for (const cmd of ['check-routes.sh', 'scan-assets.mjs']) {
    const { code, log } = await run(cmd);
    assert.equal(code, 2, log);
    assert.match(log, /origin.*json/i);
  }
});

test('validate the entire public plan before starting and preserve distinct paths', t => {
  const plan = fixture(t, ['/', '/es/', '/blog/café', '/blog/caf%C3%A9', '/es']);
  assert.deepEqual(readPlan([origin + '/', plan]).paths, ['/', '/es/', '/blog/caf%C3%A9', '/es']);
  for (const base of ['file:///tmp/', origin + '/sub', origin + '?x', 'https://user@example.invalid']) {
    assert.throws(() => readPlan([base, plan]));
  }
  for (const paths of [[], {}, [3], ['relative'], ['//example.invalid'], ['/a?b'], ['/a#b'],
    ['/a/../b'], ['/a/%2e%2e/b'], ['/a\\b'], ['/a\nb'], ['/a%2'], [' /a']]) {
    assert.throws(() => readPlan([origin, fixture(t, paths)]), JSON.stringify(paths));
  }
});

test('a later invalid entry prevents requests even for the valid prefix', async t => {
  let requests = 0;
  const base = await serve(t, (_, res) => { requests++; res.end(); });
  const result = await run('check-routes.sh', base, fixture(t, ['/', 'bad']));
  assert.equal(result.code, 2, result.log);
  assert.equal(requests, 0);
});

test('HTTP gate fails redirects and a late missing post without following redirects', async t => {
  const hits = [];
  const base = await serve(t, (req, res) => {
    hits.push(req.url);
    if (req.url === '/moved') res.writeHead(301, { location: '/destination' });
    if (req.url === '/blog/10') res.statusCode = 404;
    res.end();
  });
  const paths = ['/', '/moved', ...Array.from({ length: 11 }, (_, i) => '/blog/' + i)];
  const result = await run('check-routes.sh', base, fixture(t, [...paths, '/']));
  assert.equal(result.code, 1, result.log);
  assert.match(result.log, /BAD 404 -> \/blog\/10/);
  assert.match(result.log, /BAD 301 -> \/moved/);
  assert.deepEqual(hits.sort(), paths.sort());
  assert.equal((await run('check-routes.sh', base, fixture(t, ['/']))).code, 0);
});

test('bounded work preserves input order and observes all pages on failure', async () => {
  const paths = Array.from({ length: 19 }, (_, i) => '/' + i);
  let active = 0, peak = 0;
  const results = await runChecks({ origin, paths }, async url => {
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    if (url.endsWith('/5')) throw Error('offline');
    return { status: 200 };
  });
  assert.equal(peak, 6);
  assert.deepEqual(results.map(r => r.path), paths);
  assert.match(results[5].error, /offline/);
});

test('browser closes a context even if page creation fails', async () => {
  let closed = false;
  const browser = { newContext: async () => ({
    newPage: async () => { throw Error('page unavailable'); },
    close: async () => { closed = true; },
  }) };
  await assert.rejects(inspectPage(browser, origin + '/'), /page unavailable/);
  assert.equal(closed, true);
});

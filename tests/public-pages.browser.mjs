// Run from a project with Playwright and Chromium installed.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('Chromium checks every planned page through the application readiness marker', async t => {
  const seen = new Set();
  const server = createServer((req, res) => {
    seen.add(req.url);
    if (req.url === '/redirect') return res.writeHead(302, { location: '/' }).end();
    if (req.url.startsWith('/missing')) return res.writeHead(404).end('missing');
    res.setHeader('content-type', 'text/html');
    const fixture = {
      '/blog/10': '<img src="/missing.svg?fixture=private">',
      '/script': '<script>throw Error("fixture exception")</script>',
      '/late': '<script>setTimeout(() => {console.error("late fixture error");document.body.dataset.ready = "yes"}, 150)</script>',
      '/warning': '<script>console.warn("fixture warning")</script>',
    }[req.url] ?? '';
    res.end('<!doctype html><body' + (req.url === '/late' ? '' : ' data-ready="yes"') + '><main>Public page</main>' + fixture + '</body>');
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const dir = mkdtempSync(join(tmpdir(), 'browser-release-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const plan = join(dir, 'pages.json');
  const cli = join(import.meta.dirname, '../15-site-generation/scan-assets.mjs');
  async function run(paths, expected) {
    writeFileSync(plan, JSON.stringify(paths));
    const child = spawn(process.execPath, [cli, 'http://127.0.0.1:' + server.address().port, plan, '[data-ready]'],
      { stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 });
    let log = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { log += data; });
    const [code] = await once(child, 'close');
    assert.equal(code, expected, log);
    assert.ok(log.includes('Scanned ' + paths.length + ' routes.'), log);
    for (const path of paths) assert.ok(seen.has(path), path);
    return log;
  }
  const clean = await run(['/', '/es/contacto', '/warning'], 0);
  assert.match(clean, /WARN fixture warning/);
  const posts = Array.from({ length: 11 }, (_, i) => '/blog/' + i);
  const log = await run([...posts, '/late', '/script', '/redirect'], 1);
  assert.match(log, /\/blog\/10 FAIL 404 .*missing\.svg/);
  assert.match(log, /\/script ERROR pageerror: fixture exception/);
  assert.match(log, /\/late ERROR late fixture error/);
  assert.match(log, /\/redirect ERROR unexpected redirect/);
});

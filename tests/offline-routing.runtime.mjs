import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import test from 'node:test';

const consumer = createRequire(resolve('package.json'));
const { chromium } = consumer('playwright-core');
const load = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const [config, worker, register] = load('08-deploy-and-runtime-verification/service-worker.md')
  .split('```typescript\n').slice(1).map(x => x.split('\n```')[0]);
const code = load('06-build-and-slice-loop/pwa-kit.md').split('```js\n')[1].split('\n```')[0];
const { capture } = await import('data:text/javascript,' + encodeURIComponent(code));

test('built worker preserves HTTP errors and serves only the public fallback', { timeout: 60000 }, async t => {
  const root = mkdtempSync(resolve('pwa-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(resolve(root, 'src'));
  mkdirSync(resolve(root, 'public'));
  const put = (file, data) => writeFileSync(resolve(root, file), data);
  put('src/sw.ts', worker);
  put('src/register.ts', register);
  put('vite.config.mts', config);
  put('index.html', '<!doctype html><html><head><title>Fixture</title></head><body><h1>Online</h1><input><script type="module" src="/src/register.ts"></script></body></html>');
  put('public/offline.html', '<!doctype html><h1>Offline</h1><a href="/">Retry</a>');
  const build = () => execFileSync(resolve('node_modules/.bin/vite'), ['build'], { cwd: root, timeout: 20000 });
  execFileSync(resolve('node_modules/.bin/tsc'), ['--noEmit', '--strict', '--skipLibCheck', '--lib', 'ES2022,WebWorker',
    '--module', 'ESNext', '--moduleResolution', 'bundler', 'src/sw.ts'], { cwd: root, encoding: 'utf8' });
  build();
  let offline = false;
  const server = createServer((req, res) => {
    if (offline) return req.socket.destroy();
    if (['/catalog', '/hours'].includes(req.url)) {
      return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<h1>' + req.url + '</h1>');
    }
    if (req.url === '/about') return res.writeHead(404).end('Missing');
    if (req.url === '/api/data') return res.writeHead(200).end('Online only');
    const name = req.url === '/' ? 'index.html' : req.url.slice(1);
    if (!/^(sw\.js|assets\/[\w.-]+\.js|index\.html|offline\.html)$/.test(name)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': name.endsWith('.js') ? 'text/javascript' : 'text/html', 'Cache-Control': 'no-store' });
    res.end(readFileSync(resolve(root, 'dist', name)));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  t.after(() => browser.close());
  const previews = await capture(browser, url, (page, path) => page.getByText(path).waitFor({ timeout: 5000 }));
  assert.equal(previews.length, 3);
  assert.notDeepEqual(previews[1].bytes, previews[2].bytes);
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await page.goto(url);
  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === 'activated');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  assert.ok(await page.evaluate(() => !!navigator.serviceWorker.controller));
  assert.equal(await page.evaluate(async () => (await fetch('/api/data')).text()), 'Online only');
  const keys = await page.evaluate(async () => {
    const requests = await Promise.all((await caches.keys()).map(async name => (await caches.open(name)).keys()));
    return requests.flat().map(request => new URL(request.url).pathname);
  });
  assert.deepEqual(keys, ['/offline.html']);
  assert.equal((await page.goto(url + 'about')).status(), 404);
  offline = true;
  await page.goto(url + 'contact');
  assert.equal(await page.locator('h1').innerText(), 'Offline');
  assert.equal(await page.evaluate(() => fetch('/api/data').then(() => true, () => false)), false);
  offline = false;
  await page.getByRole('link', { name: 'Retry' }).click();
  await page.getByText('Online').waitFor();
  await page.locator('input').fill('Unsaved');
  const second = await context.newPage();
  second.setDefaultTimeout(8000);
  await second.goto(url);
  put('public/offline.html', '<!doctype html><h1>Disconnected</h1><a href="/">Retry</a>');
  build();
  await second.evaluate(async () => (await navigator.serviceWorker.ready).update());
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).waiting);
  assert.equal(await page.locator('input').inputValue(), 'Unsaved');
  await page.evaluate(async () => {
    for (const name of await caches.keys()) await caches.delete(name);
  });
  offline = true;
  assert.equal((await second.goto(url + 'contact')).status(), 503);
  await context.close();
});

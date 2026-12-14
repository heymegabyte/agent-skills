import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../06-build-and-slice-loop/custom-error-pages.md', import.meta.url), 'utf8');
const [handlers, browser] = guide.split('```js\n').slice(1).map(block => block.split('\n```')[0]);
const example = source => import('data:text/javascript,' + encodeURIComponent(source));
const pages = { 404: 'Missing', 500: 'Problem', 503: 'Maintenance' };

async function setup(options = {}) {
  const { install } = await example(handlers);
  const hooks = {};
  const app = {
    notFound(fn) { hooks.missing = fn; },
    onError(fn) { hooks.error = fn; },
    use(path, fn) { assert.equal(path, '*'); hooks.gate = fn; },
  };
  install(app, { pages, maintenance: () => null, report() {}, ...options });
  return hooks;
}

const ctx = (path, method = 'GET') => ({ req: { path, method } });

test('missing pages preserve status, brand and route boundaries', async () => {
  const { missing } = await setup();
  for (const path of ['/unknown', '/apiary']) {
    const response = await missing(ctx(path));
    assert.equal(response.status, 404);
    assert.match(response.headers.get('content-type'), /^text\/html/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(await response.text(), pages[404]);
  }
  for (const path of ['/api', '/api/posts']) {
    const response = await missing(ctx(path));
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('content-type'), 'application/problem+json');
    assert.equal((await response.json()).status, 404);
    assert.equal((await missing(ctx(path, 'HEAD'))).body, null);
  }
  assert.equal((await missing(ctx('/unknown', 'HEAD'))).body, null);
  await assert.rejects(setup({ pages: { ...pages, 500: '  ' } }));
});

test('maintenance requires an explicit decision and excludes health checks', async () => {
  for (const seconds of [0, 60, -1, 0.5, '60', undefined]) {
    const { gate } = await setup({ maintenance: () => ({ seconds }) });
    const res = await gate(ctx('/api/orders'), assert.fail);
    assert.equal(res.status, 503);
    assert.equal((await res.json()).status, 503);
    assert.equal(res.headers.get('retry-after'), [0, 60].includes(seconds) ? String(seconds) : null);
    assert.equal(await (await gate(ctx('/'), assert.fail)).text(), pages[503]);
    assert.equal((await gate(ctx('/', 'HEAD'), assert.fail)).body, null);
    assert.equal(await gate(ctx('/api/health'), () => 'probe'), 'probe');
  }
  const { gate } = await setup();
  assert.equal(await gate(ctx('/'), () => 'open'), 'open');
});

test('unexpected exceptions return safe output even if reporting fails', async () => {
  const failure = Error('internal fixture');
  for (const report of [() => { throw failure; }, async () => { throw failure; }]) {
    const { error } = await setup({ report });
    const doc = await error(failure, ctx('/'));
    assert.equal(doc.status, 500);
    assert.equal(await doc.text(), pages[500]);
    const res = await error(failure, ctx('/api/orders', 'POST'));
    assert.equal(res.status, 500);
    assert.deepEqual(await res.json(), { type: 'about:blank', title: 'Internal Server Error', status: 500 });
    const expected = new Response(null, { status: 405 });
    assert.equal(await error({ getResponse: () => expected }, ctx('/api')), expected);
  }
});

test('browser assertion rejects a soft 404 and a redirect', async () => {
  const { checkMissing } = await example(browser);
  for (const [status, redirect] of [[200, null], [404, {}]]) {
    const page = { goto: async () => ({ status: () => status, request: () => ({ redirectedFrom: () => redirect }) }) };
    await assert.rejects(checkMissing(page, '/missing', 'Atlas'), /Expected direct 404/);
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { readFeed } from '../15-site-generation/_blog-feeds.mjs';
import { prepareImages } from '../15-site-generation/_blog-images.mjs';
import identity, { REAL_HEADERS, fetchSiteAsset } from '../15-site-generation/_real-ua.mjs';

test('page requests disclose script identity without navigation claims', () => {
  assert.equal(identity, 'AgentSkillsSiteReader/1.0');
  assert.equal(REAL_HEADERS['User-Agent'], identity);
  assert.deepEqual(Object.keys(REAL_HEADERS).filter(k => /^(sec-|upgrade-)/i.test(k)), []);
});

test('both blog readers stop at denials and redirects without changing identity', async t => {
  const requests = [];
  const app = createServer((req, res) => {
    requests.push([req.url, req.headers['user-agent']]);
    const location = req.url === '/redirect' ? otherOrigin : 'http://user@127.0.0.1:' + app.address().port;
    res.writeHead(req.url === '/denied' ? 403 : 302, { Location: location });
    res.end();
  });
  await new Promise((resolve, reject) => app.once('error', reject).listen(0, '127.0.0.1', resolve));
  const other = createServer((req, res) => {
    requests.push('unexpected destination');
    res.end();
  });
  await new Promise((resolve, reject) => other.once('error', reject).listen(0, '127.0.0.1', resolve));
  const otherOrigin = 'http://127.0.0.1:' + other.address().port;
  const previous = process.env.REAL_UA;
  t.after(() => {
    app.close();
    other.close();
    if (previous === undefined) delete process.env.REAL_UA;
    else process.env.REAL_UA = previous;
  });
  process.env.REAL_UA = 'UnexpectedOverride';
  const expected = [];
  for (const path of ['/denied', '/redirect', '/credentials']) {
    const url = 'http://127.0.0.1:' + app.address().port + path;
    await assert.rejects(readFeed(url));
    await assert.rejects(prepareImages([{ imageUrl: url, slug: 'test' }], '.'));
    expected.push([path, identity], [path, identity]);
  }
  assert.deepEqual(requests, expected);
});

test('redirects share the initial signal and stop before a sixth hop', async t => {
  const signal = AbortSignal.timeout(3000);
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.signal, signal);
    assert.equal(options.redirect, 'manual');
    return new Response(null, { status: 307, headers: { location: url + 'a' } });
  });
  await assert.rejects(fetchSiteAsset('https://example.org/', { signal, headers: REAL_HEADERS }), /redirect limit/);
  assert.equal(fetch.mock.callCount(), 6);
});

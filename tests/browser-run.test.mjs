import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync('05-architecture-and-stack/cf-browser-rendering.md', 'utf8');
const blocks = [...guide.matchAll(/^```js\n([\s\S]*?)^```/gm)].map(match => match[1]);
const example = index => import('data:text/javascript,' + encodeURIComponent(blocks[index]));
const png = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10, 0);
const pdf = new TextEncoder().encode('%PDF-1.7');
const response = (body, mime, status = 200) => new Response(body, { status, headers: { 'Content-Type': mime } });

test('Quick Actions use fixed inputs, correct output types and separate paths', async () => {
  const { render } = await example(0);
  for (const mode of ['card', 'snapshot', 'document']) {
    const document = mode === 'document';
    const bytes = document ? pdf : png;
    const data = await render(mode, 'account', 'fixture', async (url, init) => {
      assert.equal(url, 'https://api.cloudflare.com/client/v4/accounts/account/browser-run/' + (document ? 'pdf' : 'screenshot'));
      assert.equal(init.method, 'POST');
      assert.ok(init.signal instanceof AbortSignal);
      const body = JSON.parse(init.body);
      assert.equal(Boolean(body.html), mode === 'card');
      assert.equal(Boolean(body.url), mode !== 'card');
      if (!document) assert.deepEqual(body.viewport, { width: 1200, height: 630 });
      return response(bytes, document ? 'application/pdf' : 'image/png');
    });
    assert.deepEqual(data, bytes);
  }
  await assert.rejects(render('constructor', 'account', 'fixture', assert.fail), /Unknown/);
});

test('no provider error, JSON or truncated signature becomes an artifact', async () => {
  const { render } = await example(0);
  for (const res of [response(png, 'image/png', 429), response(png, 'application/json'),
    response('{}', 'image/png'), response('', 'image/png'), response(png, 'image/png', 206)]) {
    await assert.rejects(render('card', 'account', 'fixture', async () => res), /Render/);
  }
  await assert.rejects(render('document', 'account', 'fixture', async () => response(png, 'application/pdf')), /Render/);
});

test('the browser closes once on each failure and success', async () => {
  const { capture } = await example(1);
  for (const failure of ['newPage', 'goto', 'http', 'waitForSelector', 'screenshot', 'pdf', 'evaluate', null]) {
    let closed = 0;
    const page = {
      setViewport() {},
      goto: () => ({ ok: () => failure !== 'http' }),
      waitForSelector() {},
      screenshot: () => png,
      pdf: () => pdf,
      evaluate: () => 'Example',
    };
    const browser = { newPage: () => page, close: () => { closed++; } };
    if (failure && failure !== 'http') {
      (failure === 'newPage' ? browser : page)[failure] = () => { throw Error(failure); };
    }
    const operation = capture(async () => browser, {});
    if (failure) await assert.rejects(operation, new RegExp(failure));
    else assert.deepEqual(await operation, { image: png, document: pdf, heading: 'Example' });
    assert.equal(closed, 1);
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { mcpCaughtError, mcpFetch, mcpHttpError, mcpOk } from '../template/utils/mcp-error-response.ts';

test('JSON scalars and deliberate no-content responses remain successful', async () => {
  for (const value of [null, false, 0, [], { items: [] }]) {
    assert.deepEqual(await mcpFetch(async () => Response.json(value)), mcpOk(value));
  }
  for (const status of [204, 205]) {
    assert.deepEqual(await mcpFetch(async () => new Response(null, { status })), mcpOk({}));
  }
});

test('malformed or absent JSON cannot become successful data', async () => {
  for (const body of ['{', '', '<html>unexpected</html>']) {
    const result = await mcpFetch(async () => new Response(body));
    assert.equal(result.isError, true);
    assert.equal(JSON.parse(result.content[0].text).code, 'INVALID_JSON');
  }
});

test('HTTP failures outrank parsing errors and omit response bodies', async () => {
  for (const status of [302, 404, 429, 503]) {
    for (const body of ['private detail', '{"message":"private detail"}']) {
      const result = await mcpFetch(async () => new Response(body, { status }));
      assert.deepEqual(result, mcpHttpError(status, null));
      assert.equal(result.isError, true);
      const error = JSON.parse(result.content[0].text);
      assert.equal(error.status, status);
      assert.equal(error.code, 'HTTP_ERROR');
      assert.doesNotMatch(result.content[0].text, /private detail/);
    }
  }
});

test('caller-supplied failure objects stay private', async () => {
  const error = new Error('private detail');
  const result = await mcpFetch(async () => { throw error; });
  assert.equal(JSON.parse(result.content[0].text).code, 'FETCH_ERROR');
  for (const item of [result, mcpCaughtError(error), mcpHttpError(500, { detail: error.message })]) {
    assert.equal(item.isError, true);
    assert.doesNotMatch(item.content[0].text, /private detail/);
  }
});

test('undefined and non-serializable success values produce a typed error', () => {
  for (const value of [undefined, 1n, () => 1]) {
    const result = mcpOk(value);
    assert.equal(result.isError, true);
    assert.equal(JSON.parse(result.content[0].text).code, 'SERIALIZATION_ERROR');
  }
});

test('count UTF-8 bytes and preserve split characters at the limit', async () => {
  const input = new TextEncoder().encode('"🌿"');
  function reply() {
    return Promise.resolve(new Response(new ReadableStream({
      start(controller) {
        controller.enqueue(input.subarray(0, 2));
        controller.enqueue(input.subarray(2));
        controller.close();
      },
    })));
  }
  assert.deepEqual(await mcpFetch(reply, 6), mcpOk('🌿'));
  const limited = await mcpFetch(reply, 5);
  assert.equal(JSON.parse(limited.content[0].text).code, 'SIZE_LIMIT_EXCEEDED');
  const invalid = await mcpFetch(async () => new Response(new Uint8Array([34, 255, 34])));
  assert.equal(JSON.parse(invalid.content[0].text).code, 'INVALID_JSON');
});

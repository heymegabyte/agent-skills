import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';
import { recordingServer } from './recording-server.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const fixture = name => JSON.parse(read(`mcp-servers/${name}-mcp/evals/${name}-golden.json`));

function score(t, result) {
  const error = t.scoring === 'error-shape';
  assert.equal(result.isError ?? false, error);
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, 'text');
  const text = result.content[0].text;
  const body = JSON.parse(text);
  assert.deepEqual(body, t.mock_response.body);
  switch (t.scoring) {
    case 'error-shape':
      assert.equal(t.expected.isError, true);
      assert.ok(t.expected_message_contains && text.includes(t.expected_message_contains));
      if (t.expected.code !== undefined) assert.equal(body.name ?? body.code, t.expected.code);
      break;
    case 'schema-valid':
      assert.ok(t.expected_schema.type);
      assert.deepEqual(validateSchemaInstance(t.expected_schema, body), []);
      break;
    case 'exact-match-keys+id-pattern-regex': {
      const { id_pattern, ...keys } = t.expected;
      assert.ok(id_pattern && typeof body.id === 'string');
      assert.match(body.id, new RegExp(id_pattern, 'u'));
      assert.partialDeepStrictEqual(body, keys);
      break;
    }
    case 'exact-match-keys':
      assert.ok(Object.keys(t.expected).length);
      assert.partialDeepStrictEqual(body, t.expected);
      for (const [key, value] of Object.entries(t.expected)) {
        if (Array.isArray(value)) assert.equal(body[key].length, value.length);
      }
      break;
    default: assert.fail('Unknown scoring method ' + t.scoring);
  }
}

async function exercise(t, server) {
  const mock = t.mock_response;
  assert.ok(mock && Number.isInteger(mock.status) && Object.hasOwn(mock, 'body'), 'missing mock');
  assert.equal(mock.status >= 400, t.scoring === 'error-shape');
  server.requests.length = 0;
  const result = await server.call({ params: { name: t.tool, arguments: t.input } });
  assert.equal(server.requests.length, 1);
  const [request] = server.requests;
  const actual = { method: request.method, url: request.url };
  if (request.body) {
    if (request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) {
      const params = new URLSearchParams(await request.text());
      actual.form = Object.fromEntries(params);
      assert.equal(params.size, Object.keys(actual.form).length);
    } else {
      assert.match(request.headers.get('content-type'), /^application\/json\b/);
      actual.json = await request.json();
    }
  }
  assert.deepEqual(actual, t.expected_request);
  score(t, result);
}

for (const name of ['github', 'openai', 'resend', 'square', 'twilio']) {
  test(name + ' offline handler', async context => {
    const suite = fixture(name);
    assert.equal(suite.server, name + '-mcp');
    assert.ok(suite.tests.length >= 5);
    assert.equal(new Set(suite.tests.map(t => t.id)).size, suite.tests.length);
    let reply;
    const server = recordingServer(read(`mcp-servers/${name}-mcp/mcp-server/src/index.ts`), {},
      () => Response.json(reply.body, { status: reply.status }));
    const names = (await server.list({})).tools.map(tool => tool.name);
    assert.equal(new Set(names).size, names.length);
    assert.equal(suite.tests.filter(t => t.tool === '__meta_list_tools').length, 1);
    for (const t of suite.tests) {
      assert.ok(t.id?.trim());
      await context.test(t.id, async () => {
        if (t.tool === '__meta_list_tools') {
          assert.equal(t.scoring, t.tool);
          assert.ok(names.length >= t.expected_tool_count_min);
          assert.ok(t.expected_tool_names_include.length);
          for (const tool of t.expected_tool_names_include) assert.ok(names.includes(tool), tool);
          return;
        }
        assert.ok(names.includes(t.tool), t.tool);
        reply = t.mock_response;
        await exercise(t, server);
      });
    }
  });
}

test('template matches the exercised Resend suite', () => {
  assert.deepEqual(JSON.parse(read('template/evals/mcp-evals/example.json')), fixture('resend'));
});

test('incomplete evidence and plausible wrong results fail', async () => {
  const [, send, error, lookup, list] = fixture('resend').tests;
  const result = (t, isError = false) => ({ isError, content: [{ type: 'text', text: JSON.stringify(t.mock_response.body) }] });
  await assert.rejects(exercise({ ...send, mock_response: undefined }, {}), /missing mock/);
  assert.throws(() => score(error, result(error)));
  assert.throws(() => score({ ...send, scoring: 'unknown' }, result(send)), /Unknown scoring/);
  send.mock_response.body.id = 'invalid';
  assert.throws(() => score(send, result(send)));
  delete lookup.mock_response.body.subject;
  assert.throws(() => score(lookup, result(lookup)));
  list.mock_response.body.data.push({});
  assert.throws(() => score(list, result(list)));
  const fake = { requests: [], async call() {
    this.requests.push(new Request('https://example.invalid/'));
    return result(list);
  } };
  await assert.rejects(exercise(list, fake), /example.invalid/);
});

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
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
  if (error && t.expected.code === 'HTTP_ERROR') {
    const status = t.mock_response.status;
    assert.equal(t.expected.status, status);
    assert.deepEqual(body, { code: 'HTTP_ERROR', status, message: 'HTTP ' + status });
  } else {
    assert.deepEqual(body, t.mock_response.body);
  }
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
  assert.ok(mock.status >= 200 && mock.status <= 599, 'invalid mock status');
  assert.equal(mock.status >= 300, t.scoring === 'error-shape');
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

function validateSuites(server, count, suites) {
  assert.equal(suites.length, count, 'inventory count mismatch for ' + server);
  assert.ok(count >= 3, 'expected at least three suites for ' + server);
  const ids = new Set();
  const cases = [];
  for (const suite of suites) {
    assert.equal(suite.server, server, 'wrong server in ' + server);
    assert.ok(Array.isArray(suite.tests) && suite.tests.length, 'empty suite for ' + server);
    for (const t of suite.tests) {
      assert.ok(typeof t.id === 'string' && t.id.trim() && typeof t.tool === 'string' && t.tool.trim());
      assert.ok(!ids.has(t.id.trim()), 'duplicate case in ' + server + ': ' + t.id);
      ids.add(t.id.trim());
      cases.push(t);
    }
  }
  assert.ok(cases.length >= 5);
  assert.equal(cases.filter(t => t.tool === '__meta_list_tools').length, 1);
  return cases;
}

async function checkLimit(t, server) {
  const input = t.scoring === 'argument-limit' ? { padding: 'x'.repeat(65537) } : t.input;
  server.requests.length = 0;
  const result = await server.call({ params: { name: t.tool, arguments: input } });
  const outbound = t.scoring === 'response-limit';
  assert.equal(server.requests.length, Number(outbound), 'unexpected request count');
  if (outbound) {
    assert.equal(server.requests[0].url, t.expected_request.url);
    assert.equal(server.requests[0].method, t.expected_request.method);
  }
  assert.equal(result.isError, true);
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, 'text');
  const error = JSON.parse(result.content[0].text);
  assert.equal(error.code, 'SIZE_LIMIT_EXCEEDED');
  assert.ok(error.message?.trim());
}

// Only execute reviewed repository code. The gateway and Project Sites run native suites.
const providers = ['bitwarden', 'github', 'openai', 'posthog', 'resend', 'square', 'stripe', 'twilio'];
const reviewed = providers.flatMap(p => [p + '-mcp', p + '-hardened-mcp']).sort();
const inventory = JSON.parse(read('mcp-servers/_registry.json')).servers;
const pairs = inventory.filter(s => s.supersedes).flatMap(s => [s.name, s.supersedes]).sort();
assert.deepEqual(pairs, reviewed, 'review new provider pairs before running their handlers');

for (const name of reviewed) {
  test(name + ' offline handler', async context => {
    const entry = inventory.find(s => s.name === name);
    const dir = new URL('../mcp-servers/' + name + '/evals/', import.meta.url);
    const suites = readdirSync(dir, { withFileTypes: true })
      .filter(file => file.name.endsWith('.json'))
      .map(file => {
        assert.ok(file.isFile(), 'expected regular suite file');
        return file.name;
      }).sort().map(file => JSON.parse(readFileSync(new URL(encodeURIComponent(file), dir), 'utf8')));
    const cases = validateSuites(name, entry.evals, suites);
    let reply;
    const server = recordingServer(read('mcp-servers/' + name + '/mcp-server/src/index.ts'), {},
      () => Response.json(reply.body, { status: reply.status }));
    const names = (await server.list({})).tools.map(tool => tool.name);
    assert.equal(new Set(names).size, names.length);
    assert.equal(names.length, entry.toolCount);
    for (const t of cases) {
      await context.test(t.id, async () => {
        if (t.tool === '__meta_list_tools') {
          assert.equal(t.scoring, t.tool);
          assert.ok(Number.isSafeInteger(t.expected_tool_count_min) && t.expected_tool_count_min > 0);
          assert.ok(names.length >= t.expected_tool_count_min);
          assert.ok(Array.isArray(t.expected_tool_names_include) && t.expected_tool_names_include.length);
          for (const tool of t.expected_tool_names_include) assert.ok(names.includes(tool), tool);
          return;
        }
        assert.ok(names.includes(t.tool), t.tool);
        if (t.scoring === 'argument-limit' || t.scoring === 'response-limit') {
          assert.equal(entry.variant, 'hardened');
          reply = { status: 200, body: { padding: 'x'.repeat(1048577) } };
          return checkLimit(t, server);
        }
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

test('reviewed provider pairs must have complete, non-overlapping suites', () => {
  const name = 'resend-mcp';
  const cases = fixture('resend').tests;
  const suites = [cases.slice(0, 2), cases.slice(2, 4), cases.slice(4)].map(tests => ({ server: name, tests }));
  assert.deepEqual(validateSuites(name, 3, suites), cases);
  assert.throws(() => validateSuites(name, 3, suites.slice(0, 2)), /inventory/);
  assert.throws(() => validateSuites(name, 2, suites.slice(0, 2)), /three/);
  assert.throws(() => validateSuites(name, 3, [suites[0], suites[1], suites[1]]), /duplicate/);
  assert.throws(() => validateSuites(name, 3, [...suites.slice(0, 2), { ...suites[2], server: 'other' }]), /server/);
  assert.throws(() => validateSuites(name, 3, [...suites.slice(0, 2), { server: name, tests: [] }]), /empty/);
});

test('an oversized-input fixture cannot pass if a request escaped', async () => {
  const server = { requests: [], async call() {
    this.requests.push(new Request('https://example.invalid/'));
    return { isError: true, content: [{ type: 'text', text: '{"code":"ARGS_TOO_LARGE"}' }] };
  } };
  await assert.rejects(checkLimit({ tool: 'example', scoring: 'argument-limit' }, server), /request count/);
});

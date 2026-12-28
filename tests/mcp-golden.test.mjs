import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';
import { recordingServer } from './recording-server.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const fixture = name => JSON.parse(read(`mcp-servers/${name}-mcp/evals/${name}-golden.json`));

function checkSelected(actual, expected) {
  if (Array.isArray(expected)) {
    assert.ok(Array.isArray(actual));
    assert.equal(actual.length, expected.length);
    expected.forEach((item, index) => checkSelected(actual[index], item));
  } else if (expected !== null && typeof expected === 'object') {
    assert.ok(actual !== null && typeof actual === 'object' && !Array.isArray(actual));
    for (const [key, value] of Object.entries(expected)) {
      assert.ok(Object.hasOwn(actual, key), 'missing ' + key);
      checkSelected(actual[key], value);
    }
  } else assert.deepEqual(actual, expected);
}

// The shared validator implements a subset. Reject any unrecognized fixture rule,
// including those under optional properties absent from the sample response.
function checkSchema(schema) {
  const allowed = {
    object: ['required', 'properties'],
    array: ['items', 'minItems', 'maxItems'],
    string: ['pattern', 'minLength', 'format'],
    integer: ['minimum', 'maximum'],
    number: ['minimum', 'maximum'],
    boolean: [],
  };
  assert.ok(typeof schema.type === 'string' && Object.hasOwn(allowed, schema.type), 'unsupported schema type');
  for (const key of Object.keys(schema)) {
    assert.ok(['type', 'enum', 'const', ...allowed[schema.type]].includes(key), 'unsupported keyword ' + key);
  }
  if ('format' in schema) assert.equal(schema.format, 'date-time');
  if ('enum' in schema) assert.ok(Array.isArray(schema.enum) && schema.enum.length);
  if ('pattern' in schema) {
    assert.equal(typeof schema.pattern, 'string');
    assert.doesNotThrow(() => new RegExp(schema.pattern, 'u'));
  }
  for (const key of ['minLength', 'minItems', 'maxItems']) {
    if (key in schema) assert.ok(Number.isSafeInteger(schema[key]) && schema[key] >= 0, key);
  }
  for (const key of ['minimum', 'maximum']) {
    if (key in schema) assert.ok(Number.isFinite(schema[key]), key);
  }
  if (schema.type === 'array') checkSchema(schema.items);
  if (schema.type === 'object') {
    assert.ok(Array.isArray(schema.required) && schema.required.length);
    assert.ok(schema.properties && typeof schema.properties === 'object' && !Array.isArray(schema.properties));
    assert.equal(new Set(schema.required).size, schema.required.length);
    for (const field of schema.required) {
      assert.equal(typeof field, 'string');
      assert.ok(Object.hasOwn(schema.properties, field), field);
    }
    for (const item of Object.values(schema.properties)) checkSchema(item);
  }
}

function score(t, result, provider) {
  const error = t.scoring === 'error-shape';
  assert.equal(Object.hasOwn(result, 'isError') ? result.isError : false, error);
  assert.ok(Array.isArray(result.content));
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, 'text');
  const text = result.content[0].text;
  assert.equal(typeof text, 'string');
  if (error) {
    // These handlers publish a single text error. Review new channels before accepting them.
    assert.deepEqual(Object.keys(result).sort(), ['content', 'isError']);
    assert.deepEqual(Object.keys(result.content[0]).sort(), ['text', 'type']);
    assert.doesNotMatch(text, /private-marker/);
  }
  const body = JSON.parse(text);
  if (error && t.expected.code === 'HTTP_ERROR') {
    const status = t.mock_response.status;
    assert.equal(t.expected.status, status);
    assert.deepEqual(body, { code: 'HTTP_ERROR', status, message: 'HTTP ' + status });
  } else if (error) {
    assert.equal(provider, 'posthog-hardened-mcp');
    assert.notDeepEqual(t.expected.body, t.mock_response.body);
    assert.deepEqual(body, t.expected.body);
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
      checkSchema(t.expected_schema);
      assert.deepEqual(validateSchemaInstance(t.expected_schema, body), []);
      break;
    case 'exact-match-keys+id-pattern-regex': {
      const { id_pattern, ...keys } = t.expected;
      assert.ok(id_pattern && typeof body.id === 'string');
      assert.match(body.id, new RegExp(id_pattern, 'u'));
      checkSelected(body, keys);
      break;
    }
    case 'exact-match-keys':
      assert.ok(Object.keys(t.expected).length);
      checkSelected(body, t.expected);
      break;
    default: assert.fail('Unknown scoring method ' + t.scoring);
  }
}

async function exercise(t, server, provider) {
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
  score(t, result, provider);
}

function checkReadFailures(cases, name) {
  const statuses = new Set();
  for (const t of cases) {
    if (t.scoring !== 'error-shape' || t.expected_request?.method !== 'GET') continue;
    const body = t.mock_response?.body;
    const diagnostic = body?.error ?? body?.errors?.[0] ?? body;
    const message = diagnostic?.message ?? diagnostic?.detail;
    const prefix = 'private-marker ' + t.id;
    if (message === prefix || message?.startsWith(prefix + ' ')) statuses.add(t.mock_response.status);
  }
  for (const status of [name.startsWith('stripe-') ? 400 : 404, 429]) {
    assert.ok(statuses.has(status), name + ' missing marked GET failure ' + status);
  }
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
  const message = outbound ? 'Response exceeds 1048576 bytes limit.' : 'Input exceeds 65536 bytes limit.';
  const text = JSON.stringify({ code: 'SIZE_LIMIT_EXCEEDED', message });
  // Compare the complete wire result, including any unexpected diagnostic channels.
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { isError: true, content: [{ type: 'text', text }] });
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
    checkReadFailures(cases, name);
    let reply;
    const server = recordingServer(read('mcp-servers/' + name + '/mcp-server/src/index.ts'), {},
      () => Response.json(reply.body, { status: reply.status }), { TWILIO_ACCESS_TOKEN: 'fixture' });
    const names = (await server.list({})).tools.map(tool => tool.name);
    assert.equal(new Set(names).size, names.length);
    assert.equal(names.length, entry.toolCount);
    assert.equal(createHash('sha256').update(JSON.stringify(names)).digest('hex'), entry.toolNamesSha256);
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
        await exercise(t, server, name);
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

function echoFixture(t) {
  return { isError: t.scoring === 'error-shape', content: [{ type: 'text', text: JSON.stringify(t.mock_response.body) }] };
}

for (const [provider, id, field, mutate] of [
  ['github', 'list-pulls-schema-valid', 'missing head SHA', body => { body[0].head.sha = null; }],
  ['github', 'list-pulls-schema-valid', 'closed pull', body => { body[0].state = 'closed'; }],
  ['openai', 'list-models-happy-path', 'missing model data', body => { delete body.data; }],
  ['openai', 'create-embedding-schema-valid', 'short embedding', body => { body.data[0].embedding.pop(); }],
  ['openai', 'create-embedding-schema-valid', 'negative token count', body => { body.usage.total_tokens = -1; }],
  ['resend', 'get-email-by-id-schema-valid', 'wrong email', body => { body.id = '00000000-0000-4000-8000-000000000002'; }],
  ['square', 'retrieve-customer-schema-valid', 'wrong customer', body => { body.customer.id = 'another-customer'; }],
  ['twilio', 'fetch-messaging-service-happy-path', 'wrong service', body => { body.sid = 'MG' + 'b'.repeat(32); }],
  ['twilio', 'fetch-messaging-service-happy-path', 'invalid timestamp', body => { body.date_created = '2026-02-30T12:00:00Z'; }],
  ['twilio', 'create-brand-registration-schema-valid', 'unknown brand status', body => { body.status = 'DELETED'; }],
]) {
  test(provider + ' rejects inconsistent ' + id + ' ' + field, () => {
    const t = fixture(provider).tests.find(item => item.id === id);
    score(t, echoFixture(t));
    mutate(t.mock_response.body);
    assert.throws(() => score(t, echoFixture(t)), assert.AssertionError);
  });
}

test('unsupported rules and malformed tool results cannot silently pass', () => {
  const t = fixture('resend').tests.find(item => item.scoring === 'schema-valid');
  const echoed = echoFixture(t);
  assert.throws(() => score(t, { ...echoed, isError: null }), assert.AssertionError);
  t.expected_schema.properties.id.oneOf = [{ const: 'another' }];
  assert.throws(() => score(t, echoed), /unsupported.*oneOf/i);
});

test('selected fields require nested arrays in order and at the expected length', () => {
  const t = fixture('openai').tests.find(item => item.id === 'create-chat-completion-happy-path');
  t.expected = { nested: { ids: [1, 2] } };
  t.mock_response.body = { nested: { ids: [1, 2, 3], optional: 'allowed' } };
  assert.throws(() => score(t, echoFixture(t)), assert.AssertionError);
  t.mock_response.body.nested.ids = [2, 1];
  assert.throws(() => score(t, echoFixture(t)), assert.AssertionError);
  t.mock_response.body.nested.ids = [1, 2];
  score(t, echoFixture(t));
});

test('PostHog errors must not echo upstream diagnostics', () => {
  const suite = JSON.parse(read('mcp-servers/posthog-hardened-mcp/evals/errors.json'));
  for (const t of suite.tests) assert.throws(() => score(t, echoFixture(t), suite.server), assert.AssertionError);
});

test('public HTTP text cannot mask a second diagnostic channel', () => {
  const suite = JSON.parse(read('mcp-servers/bitwarden-mcp/evals/errors.json'));
  const t = suite.tests[0];
  const text = JSON.stringify({ code: 'HTTP_ERROR', status: 404, message: 'HTTP 404' });
  const block = { type: 'text', text };
  const valid = { isError: true, content: [block] };
  score(t, valid, suite.server);
  for (const extra of [{ structuredContent: t.mock_response.body }, { _meta: { detail: 'unreviewed' } },
    { content: [{ ...block, _meta: t.mock_response.body }] },
    { content: [{ ...block, text: '{"message":"private-marker",' + text.slice(1) }] }]) {
    assert.throws(() => score(t, { ...valid, ...extra }, suite.server), assert.AssertionError);
  }
});

test('a second missing resource cannot replace a throttled read', () => {
  const { tests } = JSON.parse(read('mcp-servers/github-mcp/evals/failures.json'));
  checkReadFailures(tests, 'github-mcp');
  const [missing, busy] = tests;
  for (const incomplete of [
    [missing, missing],
    [busy, busy],
    [missing, { ...busy, mock_response: { status: 429, body: {} } }],
    [missing, { ...busy, mock_response: { status: 429, body: { message: 'private-marker ' + busy.id + '-other' } } }],
  ]) {
    assert.throws(() => checkReadFailures(incomplete, 'github-mcp'), assert.AssertionError);
  }
});

test('size errors cannot add diagnostics or substitute a different limit', async () => {
  const { tests } = JSON.parse(read('mcp-servers/github-hardened-mcp/evals/limits.json'));
  for (const t of tests.slice(1)) {
    const message = t.scoring === 'argument-limit' ? 'Input exceeds 65536 bytes limit.' : 'Response exceeds 1048576 bytes limit.';
    const text = JSON.stringify({ code: 'SIZE_LIMIT_EXCEEDED', message });
    const block = { type: 'text', text };
    const valid = { isError: true, content: [block] };
    const check = result => checkLimit(t, { requests: [], async call() {
      if (t.expected_request) this.requests.push(t.expected_request);
      return result;
    } });
    await check(valid);
    for (const extra of [
      { _meta: { detail: 'private-marker' } }, { structuredContent: { value: 'private-marker' } },
      { content: [{ ...block, _meta: { detail: 'private-marker' } }] },
      { content: [{ ...block, text: text.replace(message, 'private-marker') }] },
      { content: [{ ...block, text: '{"message":"private-marker",' + text.slice(1) }] },
      { content: [{ ...block, text: text.replace(message, 'Wrong limit') }] },
    ]) await assert.rejects(check({ ...valid, ...extra }), assert.AssertionError);
  }
});

test('invalid schema declarations fail even for absent optional fields', () => {
  for (const optional of [
    { type: 'string', pattern: '[' }, { type: ['string'] },
    { type: 'object', required: ['id', 'id'], properties: { id: { type: 'string' } } },
    { type: 'object', required: [1], properties: { 1: { type: 'string' } } },
  ]) {
    const t = fixture('resend').tests.find(item => item.scoring === 'schema-valid');
    t.expected_schema.properties.optional = optional;
    assert.throws(() => score(t, echoFixture(t)), assert.AssertionError);
  }
});

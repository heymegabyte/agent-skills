import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const runner = 'mcp-servers/paperclip-mcp-stdio-runner.mjs';
const triage = 'bin/gmail-mcp-inbox-triage.ts';
const frame = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: {
  name: 'search_threads', arguments: { query: 'in:inbox' },
  _meta: { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} },
} };

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'provider-scope-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const secrets = join(home, '.config', 'agent-fleet', 'secrets');
  mkdirSync(secrets, { recursive: true, mode: 0o700 });
  const mock = join(home, 'mock.mjs');
  const calls = join(home, 'calls');
  writeFileSync(mock, `
    import { appendFileSync } from 'node:fs';
    const record = row => appendFileSync(process.env.CALLS, JSON.stringify(row) + '\\n');
    process.on('exit', () => record({ unrelated: !!process.env.OTHER_SECRET,
      gmail: !!process.env.GMAIL_MCP_OAUTH_TOKEN, notion: !!process.env.NOTION_API_KEY }));
    const version = '12';
    let labels = ['INBOX', 'UNREAD'];
    globalThis.fetch = async (url, init) => {
      const { id, params: { name, arguments: args } } = JSON.parse(init.body);
      const mode = process.env.REPLY;
      record({ name, args, redirect: init.redirect, scoped: init.headers.Authorization === 'Bearer fixture' });
      if (name === 'trash_thread') labels = ['TRASH'];
      if (name === 'unlabel_thread') labels = ['UNREAD'];
      const thread = { id: 't1', historyId: version, snippet: 'security alert payment failed',
        messages: [{ id: 'm1', labelIds: mode === 'unchanged' ? ['INBOX', 'UNREAD'] : labels }] };
      const data = name === 'search_threads' ? { threads: [thread], nextPageToken: 'page-2' } : thread;
      if (mode === 'draft') thread.messages[0].labelIds = ['DRAFT', 'INBOX'];
      if (mode === 'wrong-thread') thread.id = 't2';
      if (mode === 'new-message' && !labels.includes('INBOX')) thread.messages.push({ id: 'm2', labelIds: labels });
      if (mode === 'write-error' && name === 'unlabel_thread') return new Response('private-marker', { status: 503 });
      if (mode === 'http') return new Response('private-marker', { status: 403 });
      if (mode === 'rpc') return Response.json({ jsonrpc: '2.0', id, error: { code: -1, message: 'private-marker' } });
      const result = { content: [{ type: 'text', text: JSON.stringify(data) }] };
      const response = { jsonrpc: '2.0', id, result };
      if (mode === 'mismatch') response.id = 'wrong';
      if (mode === 'empty') response.result = {};
      if (mode === 'tool') response.result = { isError: true, content: [{ type: 'text', text: 'private-marker' }] };
      if (mode === 'oversize') return new Response('x'.repeat(4_200_000), { headers: { 'content-type': 'application/json' } });
      if (mode === 'sse') return new Response(': keepalive\\r\\n\\r\\ndata: {"jsonrpc":"2.0","method":"notifications/progress"}\\n\\ndata:' +
        JSON.stringify(response) + '\\n\\n', { headers: { 'content-type': 'text/event-stream' } });
      return Response.json(response);
    };
  `);
  function run(args, extra = {}, input = '') {
    writeFileSync(calls, '');
    const child = spawnSync(process.execPath, ['--import', mock, ...args], {
      env: { HOME: home, PATH: home, CALLS: calls, GMAIL_MCP_OAUTH_TOKEN: 'fixture', ...extra },
      encoding: 'utf8', input, timeout: 5000,
    });
    assert.ifError(child.error);
    assert.doesNotMatch(child.stderr + child.stdout, /private-marker|Bearer fixture/);
    const events = readFileSync(calls, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
    return { ...child, calls: events.filter(event => event.name), state: events.at(-1) };
  }
  const gmail = extra => run([runner, 'gmail-mcp'], extra, JSON.stringify(frame) + '\n');
  return { home, secrets, run, gmail };
}

test('fleet credentials are scoped and private files cannot redirect reads', t => {
  const { secrets, run, home } = fixture(t);
  const file = join(secrets, 'NOTION_API_KEY');
  writeFileSync(join(secrets, 'OTHER_SECRET'), 'fixture', { mode: 0o600 });
  writeFileSync(file, 'fixture', { mode: 0o600 });
  const state = name => run([runner, name], { GMAIL_MCP_OAUTH_TOKEN: '' }).state;
  assert.deepEqual(state('supabase-mcp'), { unrelated: false, gmail: false, notion: false });
  assert.deepEqual(state('notion-mcp'), { unrelated: false, gmail: false, notion: true });
  chmodSync(file, 0o644);
  assert.equal(state('notion-mcp').notion, false);
  chmodSync(file, 0o600);
  const other = join(home, 'outside');
  linkSync(file, other);
  assert.equal(state('notion-mcp').notion, false);
  rmSync(file);
  symlinkSync(other, file);
  assert.equal(state('notion-mcp').notion, false);
});

test('Gmail refuses unrelated credentials and untrusted destinations', t => {
  const { gmail } = fixture(t);
  for (const env of [{ GMAIL_MCP_OAUTH_TOKEN: '', CLAUDE_CODE_OAUTH_TOKEN: 'other' },
    { GMAIL_MCP_PROXY_URL: 'https://untrusted.invalid/' }]) {
    const child = gmail(env);
    assert.equal(child.calls.length, 0);
    assert.equal(JSON.parse(child.stdout).result.isError, true);
  }
});

test('Gmail correlates JSON and SSE results and sanitizes failures', t => {
  const { gmail } = fixture(t);
  for (const mode of ['json', 'sse', 'mismatch', 'empty', 'rpc', 'http', 'tool', 'oversize']) {
    const child = gmail({ REPLY: mode });
    assert.equal(child.status, 0);
    assert.equal(child.calls.length, 1);
    assert.equal(child.calls[0].scoped, true);
    assert.equal(child.calls[0].redirect, 'error');
    const result = JSON.parse(child.stdout).result;
    assert.equal(Boolean(result.isError), !['json', 'sse'].includes(mode), mode);
  }
});

test('importing triage is inert and default invocation only previews a bounded page', t => {
  const { run } = fixture(t);
  assert.deepEqual(run(['--input-type=module', '--eval', 'await import(' + JSON.stringify(pathToFileURL(triage)) + ')']).calls, []);
  const preview = run([triage]);
  assert.equal(preview.status, 0, preview.stderr);
  assert.deepEqual(preview.calls.map(call => call.name), ['search_threads']);
  const report = JSON.parse(preview.stdout);
  assert.equal(report.hasMore, true);
  assert.deepEqual(report.threads, [{ id: 't1', historyId: '12', reviewRequired: true }]);
  assert.doesNotMatch(preview.stdout, /security alert|payment failed|page-2/);
});

test('one reviewed revision, one mutation and independent label readback', t => {
  const { run } = fixture(t);
  for (const [action, tool] of [['archive', 'unlabel_thread'], ['trash', 'trash_thread']]) {
    const child = run([triage, '--apply', action, 't1', '12']);
    assert.equal(child.status, 0, child.stderr);
    assert.deepEqual(child.calls.map(call => call.name), ['get_thread', tool, 'get_thread']);
    if (action === 'archive') assert.deepEqual(child.calls[1].args.labelIds, ['INBOX']);
    assert.equal(JSON.parse(child.stdout).verified, true);
  }
});

test('invalid, stale and uncertain selections cannot cause blind retries', t => {
  const { run } = fixture(t);
  for (const [args, mode, expected] of [
    [['--apply'], '', 0], [['--apply', 'archive', 't1', '11'], '', 1],
    [['--apply', 'archive', 't1', '12'], 'unchanged', 3], [[], 'rpc', 1],
    [['--apply', 'archive', 't1', '12'], 'write-error', 2],
    [['--apply', 'archive', 't1', '12'], 'new-message', 3],
    [['--apply', 'trash', 't1', '12'], 'wrong-thread', 1],
    [['--apply', 'trash', 't1', '12'], 'draft', 1],
  ]) {
    const child = run([triage, ...args], { REPLY: mode });
    assert.notEqual(child.status, 0);
    assert.equal(child.calls.length, expected);
  }
});

test('executor reports only supported sessions and discovers real skills', t => {
  const { run } = fixture(t);
  function invoke(name, args) {
    const input = JSON.stringify({ ...frame, params: { ...frame.params, name, arguments: args } });
    const child = run([runner, 'executor-mcp'], { PATH: process.env.PATH, PRIVATE_TOKEN: 'private-marker' }, input);
    return JSON.parse(child.stdout).result;
  }
  assert.equal(invoke('resume', { executionId: 'unknown' }).isError, true);
  const result = invoke('execute', { code: "console.log(typeof process.env.PRIVATE_TOKEN)" });
  assert.equal(result.content[0].text.trim(), 'undefined');
  const skills = JSON.parse(invoke('skills', { query: 'operating-system' }).content[0].text);
  assert.ok(skills.some(entry => entry.name === 'operating-system'));
});

test('driver shutdown is forwarded and credentials stay outside the child', { timeout: 10000 }, async t => {
  const home = mkdtempSync(join(tmpdir(), 'driver-lifecycle-'));
  const bin = join(home, '.local', 'bin');
  mkdirSync(bin, { recursive: true });
  const file = join(bin, 'cua-driver');
  writeFileSync(file, '#!' + process.execPath + '\n' + [
    'process.on("SIGTERM", () => process.exit(0));',
    'setTimeout(() => process.exit(4), 2500);',
    'console.log(process.env.PRIVATE_TOKEN ? "inherited" : "ready");',
  ].join('\n'), { mode: 0o700 });
  const child = spawn(process.execPath, [runner, 'cua-driver'], { env: { HOME: home, PRIVATE_TOKEN: 'fixture' } });
  t.after(() => {
    if (child.exitCode === null && !child.signalCode) child.kill('SIGKILL');
    rmSync(home, { recursive: true, force: true });
  });
  const closed = once(child, 'close');
  const [chunk] = await once(child.stdout, 'data');
  child.kill('SIGTERM');
  assert.deepEqual(await closed, [0, null]);
  assert.equal(chunk.toString().trim(), 'ready');
});

test('the Gmail stream reader ends on a complete split event and cancels the remaining stream', async t => {
  const { gmailClient } = await import('../bin/lib/gmail-mcp.ts');
  const original = process.env.GMAIL_MCP_OAUTH_TOKEN;
  const originalUrl = process.env.GMAIL_MCP_PROXY_URL;
  t.after(() => {
    if (original === undefined) delete process.env.GMAIL_MCP_OAUTH_TOKEN;
    else process.env.GMAIL_MCP_OAUTH_TOKEN = original;
    if (originalUrl === undefined) delete process.env.GMAIL_MCP_PROXY_URL;
    else process.env.GMAIL_MCP_PROXY_URL = originalUrl;
  });
  process.env.GMAIL_MCP_OAUTH_TOKEN = 'fixture';
  delete process.env.GMAIL_MCP_PROXY_URL;
  let cancelled = false;
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    const { id } = JSON.parse(init.body);
    const data = JSON.stringify({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: '✉' }] } });
    const bytes = Buffer.from('data: ' + data + '\r\n\r\n');
    return new Response(new ReadableStream({
      start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
      },
      cancel() { cancelled = true; },
    }), { headers: { 'content-type': 'text/event-stream; charset=utf-8' } });
  });
  const reply = await gmailClient()('search_threads', {});
  assert.equal(reply.content[0].text, '✉');
  assert.equal(cancelled, true);
});

test('Gmail accepts mixed event endings and never confirms an incomplete response', async t => {
  const { gmailClient } = await import('../bin/lib/gmail-mcp.ts');
  const original = process.env;
  process.env = { ...original, GMAIL_MCP_OAUTH_TOKEN: 'fixture', GMAIL_MCP_PROXY_URL: '' };
  t.after(() => { process.env = original; });
  let calls = 0;
  let ending;
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    calls++;
    const { id } = JSON.parse(init.body);
    const result = { content: [{ type: 'text', text: '✉' }] };
    const event = ': heartbeat\r\ndata: {"jsonrpc":"2.0",\r\ndata: "id":"' + id + '","result":' + JSON.stringify(result) + '}' + ending;
    return new Response(new ReadableStream({
      start(controller) {
        for (const byte of Buffer.from(event)) controller.enqueue(Uint8Array.of(byte));
        controller.close();
      },
    }), { headers: { 'content-type': 'text/event-stream' } });
  });
  const call = gmailClient();
  for (ending of ['\r\r', '\n\r', '\r\n\r', '\r\r\n', '\n\n', '\n\r\n', '\r\n\n', '\r\n\r\n']) {
    assert.equal((await call('search_threads', {})).content[0].text, '✉');
  }
  for (ending of ['', '\r', '\n', '\r\n']) await assert.rejects(call('search_threads', {}), /could not be verified/);
  assert.equal(calls, 12);
});

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const runner = fileURLToPath(new URL('../mcp-servers/paperclip-mcp-stdio-runner.mjs', import.meta.url));
const protocol = 'io.modelcontextprotocol/protocolVersion';
const client = 'io.modelcontextprotocol/clientInfo';
const meta = { [protocol]: '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} };
const info = { name: 'fixture', version: '1' };
const frame = (id, method, params = {}) => ({ jsonrpc: '2.0', id, method, params });
const call = id => frame(id, 'tools/call', { name: 'supabase_health', _meta: meta });
const cancel = (requestId, reason) => frame(undefined, 'notifications/cancelled', { requestId, reason });

function exchange(t, frames) {
  const home = mkdtempSync(join(tmpdir(), 'stdio-lifecycle-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const child = spawnSync(process.execPath, [runner, 'supabase-mcp'], {
    env: { HOME: home, PATH: home }, cwd: home, encoding: 'utf8', timeout: 5000,
    input: frames.map(item => JSON.stringify(item)).join('\n') + '\n',
  });
  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr);
  return child.stdout.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
}

test('only a valid initialized notification accepts the pending handshake', t => {
  const rows = exchange(t, [
    frame(0, 'initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: info }),
    frame(undefined, 'notifications/initialized', { _meta: [] }),
    frame(1, 'tools/list'),
    frame(undefined, 'notifications/initialized'),
    frame(2, 'tools/list'),
  ]);
  assert.deepEqual(rows.map(row => row.id), [0, 1, 2]);
  assert.equal(rows[1].error?.code, -32602);
  assert.equal(rows[2].result.tools[0].name, 'supabase_health');
});

test('metadata and cursor validation precede listing', t => {
  const inputs = [
    { _meta: { ...meta, [client]: { name: 'missing-version' } } },
    { _meta: { ...meta, progressToken: false } },
    { _meta: meta, cursor: 'not-issued' },
    { _meta: meta, cursor: null },
    { _meta: { ...meta, [client]: info, progressToken: 0 } },
  ];
  const rows = exchange(t, inputs.map((params, id) => frame(id, 'tools/list', params)));
  assert.deepEqual(rows.map(row => row.error?.code), [-32602, -32602, -32602, -32602, undefined]);
  assert.ok(rows.at(-1).result.tools.length);
});

test('cancellation matches typed IDs and ignores unknown or malformed notifications', t => {
  const rows = exchange(t, [
    cancel('later'), call('later'), call(0), call('0'), cancel(0), cancel(0), cancel('0', 1),
    frame(2, 'ping', { _meta: meta }),
  ]);
  assert.equal(rows.length, 3);
  assert.deepEqual(new Set(rows.map(row => row.id)), new Set(['later', '0', 2]));
  for (const row of rows) assert.equal(row.result.resultType, 'complete');
});

test('in-flight cancellation suppresses both successful and failed late replies', async t => {
  const home = mkdtempSync(join(tmpdir(), 'stdio-late-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const source = readFileSync(runner, 'utf8');
  const start = source.indexOf('function unavailableProbe(');
  const end = source.indexOf('function cfHeaders()', start);
  assert.ok(start > 0 && end > start);
  const fixture = join(home, 'fixture.mjs');
  // Block both handlers until the dispatcher consumes a second input chunk.
  writeFileSync(fixture, source.slice(0, start) + `
    function unavailableProbe(server, name) {
      let started = 0;
      runBuiltInMcpServer(server, [{ name, inputSchema: { type: "object" } }], async (_, args) => {
        if (args.queued) process.exit(42);
        if (++started === 2) process.stderr.write("ready");
        await new Promise(resolve => process.stdin.once("end", resolve));
        if (args.fail) throw new Error("late failure");
        return { content: [] };
      });
    }
  ` + source.slice(end));
  const child = spawn(process.execPath, [fixture, 'supabase-mcp'], {
    env: { HOME: home, PATH: home }, cwd: home, timeout: 5000,
  });
  const lines = frames => frames.map(item => JSON.stringify(item)).join('\n') + '\n';
  let output = '';
  let diagnostic = '';
  child.stdout.on('data', data => { output += data; });
  child.stderr.on('data', data => {
    diagnostic += data;
    if (diagnostic === 'ready') child.stdin.end(lines([cancel(1), cancel(2), frame(3, 'ping', { _meta: meta })]));
  });
  const closed = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', resolve);
  });
  const second = call(2);
  second.params.arguments = { fail: true };
  const queued = call(0);
  queued.params.arguments = { queued: true };
  child.stdin.write(lines([queued, cancel(0), call(1), second]));
  assert.equal(await closed, 0, diagnostic);
  assert.equal(diagnostic, 'ready');
  const reply = JSON.parse(output);
  assert.equal(reply.id, 3);
  assert.equal(reply.result.resultType, 'complete');
});

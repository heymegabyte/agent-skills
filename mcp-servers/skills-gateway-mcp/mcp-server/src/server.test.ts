import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';
import { buildIndex, INDEX_FILENAME, type IndexFile } from './index-builder.js';
import { createServer, loadIndex } from './index.js';

function fixture(t: TestContext, name = 'blue') {
  const root = mkdtempSync(join(tmpdir(), 'gateway # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'rules'));
  writeFileSync(join(root, 'rules', name + '.md'), '# ' + name + '\nBody');
  return root;
}

async function connect(t: TestContext, source: IndexFile | (() => IndexFile)) {
  const client = new Client({ name: 'gateway-test', version: '1' });
  const server = createServer(source);
  const [left, right] = InMemoryTransport.createLinkedPair();
  t.after(async () => { await client.close(); await server.close(); });
  await server.connect(right);
  await client.connect(left);
  return client;
}

test('advertised schema matches nonblank strings, section count and cursor constraints', async t => {
  const client = await connect(t, buildIndex(fixture(t)));
  const { tools } = await client.listTools();
  const load = tools.find(tool => tool.name === 'load_skill')!;
  assert.equal(tools.length, 3);
  assert.deepEqual(load.inputSchema.properties?.sections, {
    type: 'array', items: { type: 'string', minLength: 1, pattern: '\\S' },
    maxItems: 20, description: 'Optional headings to return.',
  });
  assert.equal((load.inputSchema.properties?.cursor as { maxLength: number }).maxLength, 64);
  for (const [name, args] of [
    ['search_skills', { query: '  ' }],
    ['find_rule', { topic: '\t' }],
    ['load_skill', { name: 'blue', sections: ['blue', ' '] }],
    ['load_skill', { name: 'blue', sections: Array(21).fill('blue') }],
  ] as const) {
    assert.equal((await client.callTool({ name, arguments: args })).isError, true);
  }
});

test('unknown tools fail at the protocol layer while ordinary misses remain successful', async t => {
  const client = await connect(t, buildIndex(fixture(t)));
  await assert.rejects(client.callTool({ name: 'no_such_tool' }),
    (err: unknown) => err instanceof McpError && err.code === ErrorCode.InvalidParams);
  assert.equal((await client.callTool({ name: 'load_skill', arguments: { name: 'unknown' } })).isError, true);
  assert.ok(!(await client.callTool({ name: 'search_skills', arguments: { query: 'absent' } })).isError);
});

test('load_skill uses one source snapshot for both the name map and directory', async t => {
  const blue = buildIndex(fixture(t));
  const red = buildIndex(fixture(t, 'red'));
  let calls = 0;
  const client = await connect(t, () => ++calls === 1 ? blue : red);
  calls = 0;
  const result = await client.callTool({ name: 'load_skill', arguments: { name: 'blue' } });
  assert.equal(calls, 1);
  assert.ok(!result.isError);
});

test('a cached digest does not excuse changed entry data', t => {
  const root = fixture(t);
  const path = join(root, INDEX_FILENAME);
  const before = process.env.SKILLS_GATEWAY_NO_CACHE;
  try {
    delete process.env.SKILLS_GATEWAY_NO_CACHE;
    const fresh = loadIndex(root);
    writeFileSync(path, JSON.stringify({ ...fresh, entries: [] }));
    assert.deepEqual(loadIndex(root).entries, fresh.entries);
    assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).entries, fresh.entries);
  } finally {
    if (before !== undefined) process.env.SKILLS_GATEWAY_NO_CACHE = before;
  }
});

test('long search and error text stays bounded and preserves Unicode', async t => {
  const client = await connect(t, buildIndex(fixture(t)));
  const text = '🟣'.repeat(32000);
  for (const [name, args] of [['search_skills', { query: text }], ['load_skill', { name: text }]] as const) {
    const response = await client.callTool({ name, arguments: args });
    const result = (response.content as { text: string }[])[0].text;
    assert.ok(result.length <= 60000);
    assert.equal(Buffer.from(result).toString(), result);
  }
});

test('linked package executable replies on stdout and exits after EOF', t => {
  const root = fixture(t);
  const command = join(root, 'gateway alias.js');
  symlinkSync(fileURLToPath(new URL('./index.js', import.meta.url)), command);
  const request = { jsonrpc: '2.0', id: 1, method: 'initialize', params: {
    protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'local', version: '1' },
  } };
  const processResult = spawnSync(process.execPath, [command], {
    input: JSON.stringify(request) + '\n', encoding: 'utf8', timeout: 10000,
    env: { SKILLS_GATEWAY_ROOT: root, SKILLS_GATEWAY_NO_CACHE: '1' },
  });
  assert.ifError(processResult.error);
  assert.equal(processResult.status, 0, processResult.stderr);
  assert.equal(JSON.parse(processResult.stdout).result.serverInfo.name, 'skills-gateway-mcp');
  assert.match(processResult.stderr, /skills-gateway.*ready/);
});

test('a removed rule produces a tool error instead of an authoritative stale summary', async t => {
  const root = fixture(t);
  const client = await connect(t, buildIndex(root));
  rmSync(join(root, 'rules/blue.md'));
  const reply = await client.callTool({ name: 'find_rule', arguments: { topic: 'blue' } });
  assert.equal(reply.isError, true);
  assert.match((reply.content as { text: string }[])[0].text, /Rule unavailable: rules\/blue.md/);
});

test('ready means the gateway can already shut down gracefully', {
  skip: process.platform === 'win32', timeout: 15000,
}, async t => {
  const child = spawn(process.execPath, [fileURLToPath(new URL('./index.js', import.meta.url))], {
    env: { SKILLS_GATEWAY_ROOT: fixture(t), SKILLS_GATEWAY_NO_CACHE: '1' },
  });
  t.after(() => { if (child.exitCode === null && !child.signalCode) child.kill('SIGKILL'); });
  const closed = once(child, 'close');
  for await (const chunk of child.stderr) {
    if (chunk.toString().includes('ready')) {
      child.kill('SIGTERM');
      break;
    }
  }
  assert.deepEqual(await closed, [0, null]);
});

test('overlapping section requests return each source range once', async t => {
  const root = fixture(t);
  const parent = '## Parent\nA\n### Details\nB\n#### Notes\nC';
  const sibling = '### Details\nB';
  writeFileSync(join(root, 'rules/blue.md'), parent + '\n## Other\nSkip\n' + sibling);
  const client = await connect(t, buildIndex(root));
  for (const sections of [
    ['Parent', 'Details', 'Notes', ' PARENT ', 'Absent', 'ABSENT'],
    ['Details', 'Notes', 'parent', 'Absent'],
  ]) {
    const result = await client.callTool({ name: 'load_skill', arguments: { name: 'rules/blue.md', sections } });
    assert.ok(!result.isError);
    const text = (result.content as { text: string }[])[0].text;
    const parts = sections[0] === 'Parent' ? [parent, sibling] : [sibling, parent];
    assert.equal(text.slice(text.indexOf('\n\n') + 2), parts.join('\n\n') + '\n\n_(sections not found: Absent)_');
  }
});

test('repeating one section cannot manufacture a second page', async t => {
  const root = fixture(t);
  const body = '## Long\n' + 'x'.repeat(32_000);
  writeFileSync(join(root, 'rules/blue.md'), body);
  const client = await connect(t, buildIndex(root));
  const result = await client.callTool({
    name: 'load_skill', arguments: { name: 'rules/blue.md', sections: ['Long', ' long '] },
  });
  assert.ok(!result.isError);
  assert.equal(result.structuredContent, undefined);
  assert.ok((result.content as { text: string }[])[0].text.endsWith(body));
});

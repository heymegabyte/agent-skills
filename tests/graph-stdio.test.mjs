import assert from 'node:assert/strict';
import { fork, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const adapter = fileURLToPath(new URL('../bin/context-graph-mcp.ts', import.meta.url));
const binding = ['binary', 'state', 'task', 'checkpoint', 'repo', 'checkout'];
const rpc = (id, method, params) => ({ jsonrpc: '2.0', method, id, params });
const valid = { tool: 'search_graph', paths: ['src/index.ts'], args: {} };
const call = (id, args) =>
  rpc(id, 'tools/call', { name: 'query_checkpoint_graph', arguments: args });
const frame = (message) => JSON.stringify(message) + '\r\n';

function exchange(messages, script = adapter) {
  const result = spawnSync(process.execPath, [script, ...binding], {
    encoding: 'utf8',
    timeout: 10000,
    input: messages.map((m) => (typeof m === 'string' ? m + '\n' : frame(m))).join(''),
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout
    .trimEnd()
    .split('\n')
    .map((line) => JSON.parse(line));
}

test('reject invalid IDs and parse errors, ignore notifications and preserve ID types', () => {
  const invalid = [null, false, {}, [], 1.5, 2 ** 53];
  const replies = exchange([
    '{',
    ...invalid.map((id) => rpc(id, 'ping')),
    rpc(undefined, 'ping'),
    rpc(0, 'ping'),
    rpc('0', 'ping'),
  ]);
  assert.equal(replies.length, invalid.length + 3);
  assert.equal(replies[0].error.code, -32700);
  for (const reply of replies.slice(1, -2)) {
    assert.equal(reply.id, null);
    assert.equal(reply.error?.code, -32600);
  }
  assert.deepEqual(
    replies.slice(-2).map((r) => r.id),
    [0, '0'],
  );
});

test('distinguish unknown methods, invalid tool calls and version negotiation', () => {
  const replies = exchange([
    rpc(1, 'missing'),
    rpc(2, 'tools/call', { name: 'missing' }),
    rpc(3, 'tools/list', []),
    rpc(4, 'initialize', { protocolVersion: 4 }),
    rpc(5, 'initialize', { protocolVersion: 'future' }),
  ]);
  assert.deepEqual(
    replies.slice(0, 4).map((r) => r.error?.code),
    [-32601, -32602, -32602, -32602],
  );
  assert.equal(replies[4].result.protocolVersion, '2025-11-25');
});

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'graph-stdio-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = join(dir, 'adapter.ts');
  copyFileSync(adapter, script);
  copyFileSync(
    fileURLToPath(new URL('../bin/context-graph.ts', import.meta.url)),
    join(dir, 'context-graph.ts'),
  );
  copyFileSync(
    fileURLToPath(new URL('../bin/context-worktree.ts', import.meta.url)),
    join(dir, 'context-worktree.ts'),
  );
  writeFileSync(
    join(dir, 'context-graph-query.ts'),
    `
    import { appendFileSync } from 'node:fs';
    appendFileSync(new URL('./calls', import.meta.url), 'call\\n');
    const {args} = JSON.parse(process.argv.at(-1));
    if (args?.fallback) {
      console.log(args.fallback);
      process.exitCode = 75;
    } else {
      console.log(JSON.stringify({isError:false, structuredContent:args?.result, content:args?.content}));
    }
  `,
  );
  return { dir, script };
}

test('enforce graph schema and UTF-8 byte limit before executing the CLI', (t) => {
  const { dir, script } = fixture(t);
  const bad = [
    { ...valid, extra: 1 },
    { ...valid, args: [] },
    { ...valid, args: null },
    ...[[], [''], ['../other'], ['/abs'], [5], Array(129).fill('x')].map((paths) => ({
      ...valid,
      paths,
    })),
    { ...valid, args: { q: '😀'.repeat(4096) } },
  ];
  const replies = exchange(
    bad.map((args, i) => call(i, args)),
    script,
  );
  assert.equal(replies.length, bad.length);
  assert.equal(existsSync(join(dir, 'calls')), false);
  for (const r of replies) assert.equal(r.error?.code, -32602);
});

test(
  'socket writes a single receipt only after a complete successful reply',
  { timeout: 15000 },
  async (t) => {
    const { dir, script } = fixture(t);
    const endpoint = join(dir, 'g.sock');
    const receipt = join(dir, 'receipt');
    const child = fork(script, ['--socket', endpoint, '--receipt', receipt, ...binding], {
      execArgv: [],
      silent: true,
    });
    t.after(() => child.kill());
    const ready = Promise.race([once(child, 'message'), once(child, 'exit')]);
    assert.equal((await ready)[0], 'graph-ready');
    const socket = connect(endpoint);
    t.after(() => socket.destroy());
    const replies = createInterface({ input: socket, crlfDelay: Infinity })[Symbol.asyncIterator]();
    async function query(id, args) {
      socket.write(frame(call(id, { ...valid, args })));
      return JSON.parse((await replies.next()).value).result;
    }
    assert.equal((await query(1, {})).isError, true);
    assert.equal(existsSync(receipt), false);
    for (const id of [2, 3]) {
      const result = await query(id, { result: { count: id } });
      assert.deepEqual(result.structuredContent, { count: id });
      assert.deepEqual(result.content, [{ type: 'text', text: JSON.stringify({ count: id }) }]);
    }
    assert.deepEqual(JSON.parse(readFileSync(receipt, 'utf8')), {
      taskId: 'task',
      checkpointId: 'checkpoint',
      repoId: 'repo',
      checkout: 'checkout',
    });
    socket.end();
  },
);

test('only exact graph fallback notices are forwarded', (t) => {
  const { script } = fixture(t);
  const text =
    '[FALLBACK: codebase_memory -> serena_or_grep | Codebase Memory index is missing for the active project]';
  const fallback = text + '\nserena_or_grep';
  const [ok, bad, unknown, malformed] = exchange(
    [
      call(1, { ...valid, args: { fallback } }),
      call(2, { ...valid, args: { fallback: fallback + '\nextra detail' } }),
      call(3, { ...valid, args: { fallback: 'unknown\nserena_or_grep' } }),
      call(4, { ...valid, args: { content: [{ type: 'text', text: 42 }] } }),
    ],
    script,
  );
  assert.deepEqual(ok.result.structuredContent, { nextTier: 'serena_or_grep' });
  assert.equal(ok.result.content[0].text, text);
  for (const { result } of [bad, unknown, malformed]) {
    assert.equal(result.isError, true);
    assert.equal(result.structuredContent, undefined);
    assert.match(result.content[0].text, /^Guarded graph query failed/);
  }
});

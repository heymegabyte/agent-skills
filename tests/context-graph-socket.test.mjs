import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { closeSync, mkdtempSync, openSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const bridge = fileURLToPath(new URL('../bin/context-graph-socket.mjs', import.meta.url));
const unavailable = 'Checkpoint graph endpoint is unavailable\n';

function launch(args, stdin = 'pipe') {
  const child = spawn(process.execPath, [bridge, ...args], { stdio: [stdin, 'pipe', 'pipe'], timeout: 5000 });
  const output = [];
  let error = '';
  child.stdout.on('data', chunk => output.push(chunk));
  child.stderr.on('data', chunk => { error += chunk; });
  const done = once(child, 'close').then(([code, signal]) => ({ code, signal, error, output: Buffer.concat(output) }));
  return { child, done };
}

async function endpoint(t, handle) {
  const dir = mkdtempSync('/tmp/graph-');
  const path = join(dir, 'private.sock');
  const server = createServer({ allowHalfOpen: true }, socket => {
    socket.on('error', () => socket.destroy());
    t.after(() => socket.destroy());
    handle(socket);
  });
  t.after(() => {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  });
  server.listen(path);
  await once(server, 'listening');
  return path;
}

test('invalid or absent endpoints produce no protocol output', async () => {
  for (const args of [[], ['relative'], ['/tmp/unused', 'extra'], ['/tmp/nonexistent-graph-' + process.pid + '/private.sock']]) {
    const result = await launch(args).done;
    assert.equal(result.code, args.length === 1 && args[0].startsWith('/') ? 1 : 2);
    assert.equal(result.output.length, 0);
    assert.match(result.error, /^(Usage: context-graph-socket ABSOLUTE_SOCKET_PATH|Checkpoint graph endpoint is unavailable)\n$/);
  }
});

test('bridge drains delayed multibyte replies after the caller ends input', async t => {
  const payload = Buffer.from('{"text":"λ"}\n'.repeat(12000));
  const path = await endpoint(t, socket => {
    const chunks = [];
    socket.on('data', chunk => chunks.push(chunk));
    socket.on('end', () => setImmediate(() => socket.end(Buffer.concat(chunks))));
  });
  const { child, done } = launch([path]);
  child.stdin.end(payload);
  assert.deepEqual(await done, { code: 0, signal: null, error: '', output: payload });
});

test('a broken caller output closes the endpoint without a stack trace', async t => {
  const path = await endpoint(t, socket => socket.write('reply\n'));
  const { child, done } = launch([path]);
  child.stdout.destroy();
  assert.deepEqual(await done, { code: 1, signal: null, error: unavailable, output: Buffer.alloc(0) });
});

test('a failed stdin read closes the endpoint without a stack trace', async t => {
  const path = await endpoint(t, socket => socket.resume());
  const fd = openSync(path + '.input', 'wx');
  try {
    assert.deepEqual(await launch([path], fd).done, { code: 1, signal: null, error: unavailable, output: Buffer.alloc(0) });
  } finally {
    closeSync(fd);
  }
});

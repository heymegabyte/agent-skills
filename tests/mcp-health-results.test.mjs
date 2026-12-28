import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/mcp-healthcheck.mjs', import.meta.url));

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'mcp checks '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const mock = join(home, 'net.cjs');
  writeFileSync(
    mock,
    `
    const net = require('node:net');
    net.createConnection = ({ host, port }, connected) => {
      const socket = new net.Socket();
      process.nextTick(() => {
        if (host === '::1' && Number(port) === 443) connected();
        else if (host === 'slow.invalid') socket.emit('timeout');
        else if (host === 'private-marker.invalid') socket.emit('error', { code: 'private-marker' });
        else socket.emit('error', Object.assign(new Error(), { code: 'ECONNREFUSED' }));
      });
      return socket;
    };
  `,
  );
  function run(mcpServers, json = true) {
    writeFileSync(join(home, '.claude.json'), JSON.stringify({ mcpServers }));
    const result = spawnSync(
      process.execPath,
      ['--require', mock, cli, ...(json ? ['--json'] : [])],
      {
        cwd: home,
        env: { HOME: home, PATH: home },
        timeout: 5000,
        encoding: 'utf8',
      },
    );
    assert.ifError(result.error);
    assert.equal(result.signal, null);
    return result;
  }
  return { home, run };
}

test('check launchers without running npx or claiming package resolution', (t) => {
  const { home, run } = fixture(t);
  writeFileSync(join(home, 'npx'), '#!/bin/sh\n: > ran\nexit 1\n', { mode: 0o755 });
  const result = run({ tools: { command: 'npx', args: ['-y', 'example'] } });
  assert.equal(existsSync(join(home, 'ran')), false);
  assert.equal(result.status, 0);
  assert.match(JSON.parse(result.stdout)[0].detail, /executable.*only/i);
});

test('require executable files even for bash and absolute paths', (t) => {
  const { home, run } = fixture(t);
  mkdirSync(join(home, 'dir'));
  writeFileSync(join(home, 'data'), '');
  const result = run({
    a: { command: 'bash' },
    b: { command: 'dir' },
    c: { command: 'data' },
    d: { command: process.execPath },
  });
  assert.deepEqual(
    JSON.parse(result.stdout).map((r) => r.status),
    ['UNREACHABLE', 'UNREACHABLE', 'UNREACHABLE', 'ACTIVE'],
  );
  assert.equal(result.status, 1);
});

test('isolate malformed entries and finish both report formats', (t) => {
  const { run } = fixture(t);
  const servers = {
    z: { command: process.execPath },
    a: { type: 'http', url: 'broken' },
    b: { type: 'http', url: 'file:///tmp/test' },
    c: { command: 'npx', args: [null] },
    d: null,
  };
  const result = run(servers);
  assert.equal(result.status, 1);
  assert.deepEqual(
    JSON.parse(result.stdout).map((r) => r.server),
    ['a', 'b', 'c', 'd', 'z'],
  );
  const report = run(servers, false);
  assert.equal(report.status, 1);
  assert.match(report.stdout, /1 ACTIVE  0 UNREACHABLE  4 UNKNOWN/);
});

test('report TCP success, timeout and refusal with a failed JSON exit', (t) => {
  const { run } = fixture(t);
  const result = run({
    a: { type: 'http', url: 'https://[::1]/mcp' },
    b: { type: 'http', url: 'http://slow.invalid/mcp' },
    c: { type: 'http', url: 'http://refused.invalid/mcp' },
  });
  const [ok, timeout, refused] = JSON.parse(result.stdout);
  assert.equal(ok.status, 'ACTIVE');
  assert.match(timeout.detail, /timed out/);
  assert.match(refused.detail, /ECONNREFUSED/);
  assert.equal(result.status, 1);
});

test('distinguish an empty map from a malformed map', (t) => {
  const { run } = fixture(t);
  assert.equal(run({}).status, 0);
  assert.equal(run([]).status, 1);
  assert.equal(run(null).status, 1);
});

test('keep launcher, endpoint and exception values out of both reports', (t) => {
  const { home, run } = fixture(t);
  writeFileSync(join(home, 'private-marker'), '', { mode: 0o755 });
  const servers = {
    a: { command: 'private-marker', args: ['--token', 'private-marker'], env: { KEY: 'private-marker' } },
    b: { command: '/missing/private-marker' },
    c: { type: 'http', url: 'https://user:private-marker@[::1]/private-marker?k=private-marker' },
    d: { type: 'http', url: 'https://private-marker.invalid' },
  };
  for (const json of [true, false]) {
    const result = run(servers, json);
    assert.equal(result.status, 1);
    assert.doesNotMatch(result.stdout + result.stderr, /private-marker/);
    if (json) {
      const rows = JSON.parse(result.stdout);
      for (const row of rows) assert.deepEqual(Object.keys(row).sort(), ['detail', 'server', 'status', 'type']);
      assert.deepEqual(rows.map(row => row.status), ['ACTIVE', 'UNREACHABLE', 'ACTIVE', 'UNREACHABLE']);
      assert.match(rows[3].detail, /connection failed/);
    }
  }
});

test('server names cannot add terminal rows or change text direction', (t) => {
  const { run } = fixture(t);
  const result = run({ ['notes\r\nforged\x1b[31m\u2028\u202e']: { command: process.execPath } }, false);
  assert.equal(result.status, 0);
  assert.doesNotMatch(result.stdout, /\r|\nforged|\x1b|\u2028|\u202e/);
  assert.match(result.stdout, /notes.*forged.*ACTIVE/);
});

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { recordingServer } from './recording-server.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(path, 'utf8');
const registry = JSON.parse(read(join(root, 'mcp-servers/_registry.json')));
const marker = 'private-marker\nsecond-line';

async function rejectUnknown(source) {
  const runtime = recordingServer(source, {}, undefined, { POSTHOG_PERSONAL_API_KEY: '' });
  for (const name of [marker, 'unknown'.repeat(8192)]) {
    await assert.rejects(runtime.call({ params: { name, arguments: {} } }), {
      code: -32602,
      message: 'MCP error -32602: Unknown tool',
    });
  }
  assert.equal(runtime.requests.length, 0);
  assert.ok((await runtime.list({})).tools.length);
}

async function rejectStartup(source) {
  const start = source.indexOf('async function main(');
  assert.notEqual(start, -1);
  for (const error of [new Error(marker), marker]) {
    let stderr = '';
    let status;
    await runInNewContext(stripTypeScriptTypes(source.slice(start)), {
      StdioServerTransport: class {},
      server: {
        connect: async () => {
          throw error;
        },
      },
      process: {
        stderr: {
          write: (text) => {
            stderr += text;
          },
        },
        exit: (code) => {
          status = code;
        },
      },
    });
    assert.equal(status, 1);
    assert.equal(stderr, 'MCP server startup failed.\n');
  }
}

const paired = registry.servers.flatMap((row) =>
  row.supersedes ? [row.name, row.supersedes] : [],
);
assert.equal(new Set(paired).size, 16);
for (const name of paired) {
  const source = read(join(root, 'mcp-servers', name, 'mcp-server/src/index.ts'));
  test(name + ' rejects absent tools before provider configuration', () => rejectUnknown(source));
  test(name + ' keeps transport errors private', () => rejectStartup(source));
}

test('fresh stdio and HTTP dispatchers reject unknown names', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'forge-boundary-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const spec = join(dir, 'input.json');
  writeFileSync(
    spec,
    JSON.stringify({
      openapi: '3.1.0',
      info: { title: 'Fixture', version: '1' },
      servers: [{ url: 'https://example.invalid' }],
      paths: { '/sample': { get: { operationId: 'sample', responses: {} } } },
    }),
  );
  for (const transport of ['stdio', 'http']) {
    for (const flags of [[], ['--harden']]) {
      const out = join(dir, transport + flags.length);
      execFileSync(process.execPath, [
        join(root, 'bin/forge-skill-from-openapi.mjs'),
        spec,
        out,
        '--target',
        'mcp-server',
        '--transport',
        transport,
        ...flags,
      ]);
      const source = read(join(out, 'mcp-server/src/index.ts'));
      const dispatcher = transport === 'stdio' ? source
        : source.split('// ── Fetch handler')[0] + '\ncreateMcpServer({ API_KEY: "fixture" });';
      const runtime = recordingServer(dispatcher, {}, undefined, { API_KEY: 'fixture' });
      const request = await runtime.send('sample', {});
      assert.equal(request.redirect, 'error');
      assert.equal(request.credentials, 'omit');
      assert.equal(request.headers.get('authorization'), 'Bearer fixture');
      if (transport === 'stdio') {
        await rejectUnknown(source);
        await rejectStartup(source);
      } else {
        const factory = source.split('// ── Fetch handler')[0];
        await rejectUnknown(factory + '\ncreateMcpServer({});');
      }
    }
  }
});

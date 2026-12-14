import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordingServer } from './recording-server.mjs';

const forge = fileURLToPath(new URL('../bin/forge-skill-from-openapi.mjs', import.meta.url));
const base = { openapi: '3.1.1', info: { title: 'Catalog', version: '1' }, servers: [{ url: 'https://example.invalid/' }] };
const read = { responses: { 204: { description: 'Empty' } } };

function run(t, spec, flags = [], fail = false) {
  const root = mkdtempSync(join(tmpdir(), 'openapi forge '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'input.json');
  const out = join(root, 'output');
  writeFileSync(file, typeof spec === 'string' ? spec : JSON.stringify({ ...base, ...spec }));
  const result = spawnSync(process.execPath, [forge, file, out, ...flags], { encoding: 'utf8' });
  if (fail) {
    assert.equal(result.status, 1, result.stdout);
    assert.equal(existsSync(out), false);
    return result.stderr;
  }
  assert.equal(result.status, 0, result.stderr);
  return { out, text: path => readFileSync(join(out, path), 'utf8'), log: result.stdout };
}

async function server(files) {
  const helper = await import(pathToFileURL(join(files.out, 'mcp-server/src/mcp-error-response.ts')));
  return recordingServer(files.text('mcp-server/src/index.ts'), helper);
}

test('client, command and tool agree on local Path Items, repeated placeholders and server defaults', async t => {
  const spec = {
    servers: [{ url: 'https://{region}.invalid/{version}/', variables: {
      region: { default: 'east', enum: ['east', 'west'] }, version: { default: 'v3' },
    } }],
    components: { pathItems: { Item: { get: { ...read, operationId: 'readItem' },
      parameters: [{ name: 'item-id', in: 'path', required: true, schema: { type: 'string' } }] } } },
    paths: {
      'x-metadata': { get: { ...read, operationId: 'phantom' } },
      '/items/{item-id}/{item-id}': { $ref: '#/components/pathItems/%49tem' },
    },
  };
  const files = run(t, spec);
  const command = files.text('commands/get-items-item-id-item-id.md');
  assert.match(command, /https:\/\/east\.invalid\/v3\/items\/\$\{ITEM_ID\}\/\$\{ITEM_ID\}/);
  assert.doesNotMatch(files.text('SKILL.md'), /x-metadata/);
  execFileSync('tsc', ['--strict', '--target', 'es2022', '--module', 'commonjs', 'client.ts', 'types.ts'], { cwd: files.out });
  const { CatalogClient } = await import(pathToFileURL(join(files.out, 'client.js')));
  const expected = 'https://east.invalid/v3/items/a%2Fb/a%2Fb';
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  await new CatalogClient('').readItem('a/b');
  assert.equal(fetch.mock.calls[0].arguments[0], expected);
  const runtime = await server(run(t, spec, ['--target=mcp-server']));
  assert.equal((await runtime.list()).tools.length, 1);
  assert.equal((await runtime.send('readItem', { 'item-id': 'a/b' })).url, expected);
});

test('tool names reserve explicit IDs before assigning unique fallback slugs', async t => {
  const paths = { '/a-b': { get: read }, '/a/b': { get: read }, '/other': { get: { ...read, operationId: 'get-a-b' } } };
  const files = run(t, { paths }, ['--target', 'mcp-server', '--harden']);
  const runtime = await server(files);
  const names = Array.from((await runtime.list()).tools, tool => tool.name);
  assert.deepEqual(names, ['get-a-b-2', 'get-a-b-3', 'get-a-b']);
  for (const [i, name] of names.entries()) {
    assert.ok(files.text('mcp-server/README.md').includes('`' + name + '`'));
    assert.equal(new URL((await runtime.send(name, {})).url).pathname, Object.keys(paths)[i]);
  }
  assert.match(files.log, /scaffold/i);
  assert.doesNotMatch(files.log, /Hardening: ENABLED/);
});

test('JSON BOM and escaped local pointer aliases work with explicit server overrides', t => {
  const spec = { ...base, openapi: '3.0.4', servers: [{ url: 'https://{region}.invalid' }],
    'x-items': { 'a/b~c': { get: read } }, paths: { '/demo': { $ref: '#/x-items/a~1b~0c' } } };
  const files = run(t, '\uFEFF' + JSON.stringify(spec), ['--base-url=https://override.invalid']);
  assert.match(files.text('commands/get-demo.md'), /https:\/\/override\.invalid\/demo/);
});

test('bad generation inputs fail before any output exists', t => {
  const operation = { ...read, operationId: 'repeated' };
  for (const [spec, flags, expected] of [
    [{ paths: { '/a': { $ref: '#/paths/~1a' } } }, [], /Path Item/],
    [{ paths: { '/a': { $ref: '#/components/pathItems/Missing' } } }, [], /Path Item/],
    [{ paths: { '/a': { $ref: 'other.json#/paths/~1a' } } }, [], /Path Item/],
    [{ paths: { '/a': { get: operation }, '/b': { get: operation } } }, ['--target=mcp-server'], /operationId/],
    [{ servers: [{ url: 'https://{host}.invalid' }] }, [], /server variable/i],
    [{ openapi: '2.0' }, [], /OpenAPI/],
    [{}, ['--target=typo'], /target/],
    [{}, ['--transport=typo', '--target=mcp-server'], /transport/],
    [{}, ['--name'], /name/],
  ]) assert.match(run(t, spec, flags, true), expected);
});

test('case-sensitive and inferred placeholders each get a separate shell variable', t => {
  const files = run(t, { paths: { '/pair/{id}/{ID}': { get: read } } });
  assert.ok(files.text('commands/get-pair-id-id.md').includes('/pair/${ID}/${ID_2}'));
});

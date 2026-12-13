import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const forge = fileURLToPath(new URL('./forge-skill-from-openapi.mjs', import.meta.url));
const json = schema => ({ content: { 'application/json': { schema } } });
const ref = name => ({ $ref: '#/components/' + name });

test('forge compiles local references, aliases and paths and respects base URL overrides', async t => {
  const root = mkdtempSync(join(tmpdir(), 'forge-client-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'spec.json');
  writeFileSync(file, JSON.stringify({
    openapi: '3.1.0', info: { title: 'Demo', version: '1' },
    components: {
      parameters: { id: { in: 'path', name: 'class', required: true, schema: { type: 'string' } } },
      schemas: {
        'foo-bar': { type: 'string', description: 'a */ delimiter' },
        'foo.bar': { type: 'integer' },
        'class': { oneOf: [ref('schemas/foo-bar'), ref('schemas/foo.bar')] },
        saveResponse: { type: 'object', properties: { 'foo-bar': ref('schemas/class') } },
      },
      requestBodies: { save: json({ type: 'boolean' }) },
      responses: { saved: json(ref('schemas/saveResponse')) },
    },
    paths: {
      '/demo/{class}/{foo-bar}': {
        parameters: [ref('parameters/id'), { name: 'class', in: 'query', description: 'inherited' }],
        post: {
          operationId: 'save',
          parameters: [{ name: 'class', in: 'query', description: 'overridden' }],
          requestBody: ref('requestBodies/save'), responses: { 201: ref('responses/saved') },
        },
      },
      '/items': { get: { operationId: 'items/list', responses: { 204: { description: 'empty' } } } },
      '/more': { get: { operationId: 'items-list', responses: {} } },
      '/extra': { get: { responses: { 206: json({ type: ['integer', 'null'] }) } } },
    },
  }));
  execFileSync(process.execPath, [forge, file, root]);
  execFileSync('tsc', ['--strict', '--target', 'es2022', '--module', 'commonjs', 'client.ts', 'types.ts'], { cwd: root });
  const md = readFileSync(join(root, 'commands/post-demo-class-foo-bar.md'), 'utf8');
  assert.match(md, /overridden/);
  assert.doesNotMatch(md, /inherited/);
  const types = readFileSync(join(root, 'types.ts'), 'utf8');
  assert.match(types, /number \| null/);
  assert.doesNotMatch(types, /export type saveResponse = saveResponse/);
  const { DemoClient } = await import(pathToFileURL(join(root, 'client.js')));
  const client = new DemoClient('', 'https://example.invalid/v1/');
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([url, init.body]);
    return new Response(null, { status: 204 });
  });
  await client.save('a/b', 'two words', { class: 'x+y' }, false);
  assert.deepEqual(calls, [['https://example.invalid/v1/demo/a%2Fb/two%20words?class=x%2By', 'false']]);
  assert.equal(await client.items_list(), undefined);
  assert.equal(await client.items_list_2(), undefined);
});

test('all checked-in clients compile together and construct URLs offline', async t => {
  const out = mkdtempSync(join(tmpdir(), 'forge-snapshots-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const skills = fileURLToPath(new URL('../skills/', import.meta.url));
  const packages = ['bitwarden', 'github', 'openai', 'posthog', 'resend', 'square', 'stripe', 'twilio'];
  const sources = packages.flatMap(name => [join(name, 'client.ts'), join(name, 'types.ts')]);
  execFileSync('tsc', ['--strict', '--target', 'es2022', '--module', 'commonjs', '--outDir', out, ...sources], { cwd: skills });
  const base = 'https://example.invalid/test/';
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([url, init.method]);
    return new Response(null, { status: 204 });
  });
  for (const name of packages) {
    const { default: exports } = await import(pathToFileURL(join(out, name, 'client.js')));
    const [Client] = Object.values(exports);
    const client = new Client('', base);
    const methods = Object.getOwnPropertyNames(Client.prototype).filter(k => !['constructor', 'request'].includes(k));
    assert.ok(methods.length > 0);
    for (const key of methods) {
      const before = calls.length;
      await client[key](...Array(client[key].length).fill('a/b'));
      assert.equal(calls.length, before + 1);
      const [url] = calls.at(-1);
      assert.ok(url.startsWith(base), `${name}.${key} ignored the base URL`);
      assert.doesNotMatch(url.slice(base.length), /[{}]|undefined|^\/|a\/b/);
    }
  }
});

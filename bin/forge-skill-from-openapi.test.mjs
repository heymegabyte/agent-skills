import { createHash } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// The fixture compiler emits CommonJS. Resolve from its output rather than the test package.
function compiledClient(root) {
  const load = createRequire(join(root, 'fixture.cjs'));
  return load('./client.js');
}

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
      '/named/{encodePathPart}': { get: { operationId: 'named', responses: {} } },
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
  const { DemoClient } = compiledClient(root);
  const client = new DemoClient('', 'https://example.invalid/v1/');
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([url, init.body]);
    return new Response(null, { status: 204 });
  });
  await client.save('a/b', 'two words', { class: 'x+y' }, false);
  assert.deepEqual(calls, [['https://example.invalid/v1/demo/a%2Fb/two%20words?class=x%2By', 'false']]);
  await assert.rejects(client.named('..'), /Invalid path parameter/);
  assert.equal(calls.length, 1);
  await client.named('a/b');
  assert.equal(calls[1][0], 'https://example.invalid/v1/named/a%2Fb');
  assert.equal(await client.items_list(), undefined);
  assert.equal(await client.items_list_2(), undefined);
});

test('every published alias resolves and every client operation preserves its HTTP contract', async t => {
  const out = mkdtempSync(join(tmpdir(), 'forge-snapshots-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const skills = fileURLToPath(new URL('../skills/', import.meta.url));
  const inventory = JSON.parse(readFileSync(new URL('../fixtures/forge-client-inventory.json', import.meta.url), 'utf8'));
  const template = readFileSync(new URL('../forge-templates/client.ts.tpl', import.meta.url), 'utf8');
  const digest = rows => createHash('sha256').update(rows.join('\n')).digest('hex');
  const published = readdirSync(skills).filter(name => existsSync(join(skills, name, 'client.ts')));
  assert.deepEqual(Object.keys(inventory).sort(), published.sort(), 'client inventory membership');
  const files = Object.keys(inventory).flatMap(name => [join(name, 'client.ts'), join(name, 'types.ts')]);
  const flags = ['--strict', '--isolatedModules', '--target', 'es2022', '--module', 'commonjs'];
  execFileSync('tsc', [...flags, '--declaration', '--outDir', out, ...files], { cwd: skills });
  const base = 'https://example.invalid/test/';
  const checks = ['type Valid<T> = 0 extends (1 & T) ? false : [T] extends [never] ? false : true;', 'type Check<T extends true> = T;'];
  let calls = 0;
  let request;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls++;
    request = new Request(url, init);
    return Response.json({ verified: true });
  });
  for (const [name, { count, routesHash, aliasCount, aliasesHash }] of Object.entries(inventory)) {
    const source = readFileSync(join(skills, name, 'client.ts'), 'utf8');
    const types = readFileSync(join(skills, name, 'types.ts'), 'utf8');
    const aliases = [...types.matchAll(/^export type (\w+) =/gm)].map(m => m[1]);
    assert.equal(aliases.length, aliasCount, name);
    assert.equal(digest(aliases), aliasesHash, name + ' alias drift');
    checks.push("import type * as " + name + " from './" + name + "/types.js';");
    for (const alias of aliases) checks.push('type Test' + checks.length + ' = Check<Valid<' + name + '.' + alias + '>>;');
    const exports = compiledClient(join(out, name));
    const [Client] = Object.values(exports);
    const credentials = { keySid: 'SK' + 'b'.repeat(32), keySecret: 'synthetic-only' };
    const client = new Client(name === 'twilio' ? credentials : '', base);
    for (const invalid of ['http://example.invalid', 'https://', 'https:///host', 'https://user:pass@host', 'https://@host', 'https://host?', 'https://host#fragment', 'https://host\\path', 'https://host\npath', 'https://host:99999']) {
      assert.throws(() => new Client('token', invalid), { name: 'TypeError', message: /absolute API base URL/ });
    }
    if (name !== 'twilio') {
      for (const invalid of [null, undefined, {}, ' ', 'bad token', 'token\r\n']) {
        assert.throws(() => new Client(invalid, base), /API token/);
      }
    }
    const keys = Object.getOwnPropertyNames(Client.prototype).filter(k => !['constructor', 'request'].includes(k));
    assert.equal(keys.length, count);
    const marker = source.indexOf('  async ');
    const twilio = name === 'twilio';
    const prefix = template.split('{{methods}}')[0].replace('{{api}}', name).replace('{{className}}', Client.name)
      .replace('{{credentialHelper}}', twilio ? readFileSync(new URL('../forge-templates/mcp-twilio-auth.ts.tpl', import.meta.url), 'utf8') + '\n' : '')
      .replace('{{credentialType}}', twilio ? 'string | { keySid: string; keySecret: string }' : 'string')
      .replace('{{authorization}}', twilio ? 'twilioAuthorization(this.apiToken)' : "this.apiToken ? 'Bearer ' + this.apiToken : ''")
      .replace('{{validateToken}}', twilio ? '' : "\n    if (typeof apiToken !== 'string' || /[^!-~]/.test(apiToken)) throw new TypeError('Invalid API token');")
      .replace('{{versionHeader}}', name === 'square' ? '\n    headers.set(\'Square-Version\', "2026-05-20");' : '')
      .replace('{{defaultBase}}', source.match(/baseUrl: string(.*),/)[1]);
    assert.equal(source.slice(0, marker), prefix, name + ' template drift');
    const docs = readFileSync(join(skills, name, 'references/operations.md'), 'utf8');
    const index = [...docs.matchAll(/^- `(\w+)` · `([A-Z]+) ([^`]+)`/gm)];
    assert.equal(index.length, count, name + ' incomplete method guide');
    const routes = [];
    for (const [, key, args, verb, call] of source.matchAll(/^  async (\w+)\((.*)\): Promise<.+> \{\n    return this.request\('(\w+)', (.*)\);/gm)) {
      const label = name + '.' + key;
      const path = call.split(', body, ')[0].split(', undefined, ')[0].replace(/^appendQuery\(/, '').replace(/, query(?:, true)?\)$/, '');
      const params = [...args.split(/\b(?:body|query)\??: /, 1)[0].matchAll(/(\w+): string\b/g)].map(m => m[1]);
      // Keep the original route digest independent of the internal encoder name.
      const canonicalPath = path.replace(/\bencodePathPart\((\w+)\)/g, 'encodeURIComponent($1)');
      const templatePath = [...canonicalPath.matchAll(/"([^"]+)"|encodeURIComponent\((\w+)\)/g)]
        .map(([, literal, param]) => literal ?? '{' + param + '}').join('');
      assert.deepEqual(index[routes.length].slice(1), [key, verb, templatePath], label + ' guide drift');
      routes.push([key, verb, params.join(','), canonicalPath].join('|'));
      const inputs = params.map((_, i) => 'p' + i + '/a +?#🌍');
      const query = /\bquery\??: Query/.test(args);
      const body = /\bbody\??: /.test(args);
      if (query) inputs.push({ tag: ['a+b', 'x & y'], limit: 0, active: false });
      if (name === 'resend' && key === 'postemailsBatch') inputs.push([{ from: 'a@example.invalid', to: 'b@example.invalid', subject: 'demo', text: 'demo' }]);
      else if (name === 'resend' && key === 'patchcontactsContactIdTopics') inputs.push([{ id: 'demo', subscription: 'opt_in' }]);
      else if (body) inputs.push({ value: 'a+b & c', zero: 0, active: false });
      if (aliases.includes(key + 'Body')) {
        if (verb === 'GET' || (name === 'stripe' && verb === 'DELETE')) assert.ok(query, label);
        else assert.ok(body, label);
      }
      const before = calls;
      for (let i = 0; i < params.length; i++) {
        for (const invalid of [undefined, null, '', ' ', '.', '..', ' .. ', '\ud800']) {
          const rejected = inputs.slice();
          rejected[i] = invalid;
          await assert.rejects(client[key](...rejected), /Invalid path parameter/, label + '.' + params[i]);
        }
      }
      assert.equal(calls, before, label + ' sent an invalid request');
      const result = await client[key](...inputs);
      assert.equal(calls, before + 1, label);
      if (!twilio && routes.length === 1) {
        await new Client('fixture', base)[key](...inputs);
        assert.equal(request.headers.get('authorization'), 'Bearer fixture', label);
        assert.equal(request.redirect, 'error', label);
        assert.equal(request.credentials, 'omit', label);
        await client[key](...inputs);
      }
      assert.equal(request.method, verb, label);
      assert.equal(request.redirect, 'error', label);
      assert.equal(request.credentials, 'omit', label);
      if (!twilio) assert.equal(request.headers.has('authorization'), false, label);
      if (name === 'twilio') {
        assert.equal(request.headers.get('authorization'), 'Basic ' + btoa(credentials.keySid + ':' + credentials.keySecret));
      }
      assert.equal(request.headers.get('Square-Version'), name === 'square' ? '2026-05-20' : null, label);
      assert.ok(request.url.startsWith(base), label);
      const url = new URL(request.url);
      for (let i = 0; i < params.length; i++) assert.ok(url.pathname.includes(encodeURIComponent(inputs[i])), label);
      assert.doesNotMatch(url.pathname, /[{}]|undefined|\/\//, label);
      if (query) {
        const tags = name === 'stripe' ? [url.searchParams.get('tag[0]'), url.searchParams.get('tag[1]')] : url.searchParams.getAll('tag');
        assert.deepEqual(tags, ['a+b', 'x & y'], label);
        assert.equal(url.searchParams.get('limit'), '0', label);
        assert.equal(url.searchParams.get('active'), 'false', label);
      } else assert.equal(url.search, '', label);
      if (!body) assert.equal(request.body, null, label);
      else if (name === 'twilio' || name === 'stripe' || call.includes("'multipart'")) {
        const form = await request.formData();
        assert.equal(form.get('value'), 'a+b & c', label);
        assert.equal(form.get('active'), 'false', label);
        assert.equal(form.get('zero'), '0', label);
      } else assert.deepEqual(await request.json(), inputs.at(-1), label);
      if (call.endsWith(', true')) assert.ok(result instanceof ArrayBuffer, label);
      else assert.deepEqual(result, { verified: true }, label);
    }
    assert.equal(routes.length, count, name);
    assert.equal(digest(routes), routesHash, name + ' path, verb or parameter drift');
    if (name === 'twilio') {
      await new Client('oauth-fixture', base).ListService();
      assert.equal(request.headers.get('authorization'), 'Bearer oauth-fixture');
      const before = calls;
      await assert.rejects(new Client({ keySid: credentials.keySid }, base).ListService(), /Twilio/);
      assert.equal(calls, before);
    }
    if (name === 'posthog') assert.throws(() => new Client(''), /absolute API base URL/);
    if (name === 'stripe') {
      await client.PostPaymentIntents({ amount: 123, metadata: { sample: 'yes' }, expand: ['latest_charge'] });
      const form = await request.formData();
      assert.equal(form.get('metadata[sample]'), 'yes');
      assert.equal(form.get('expand[0]'), 'latest_charge');
    }
    t.diagnostic(name + ' ' + routes.length + ' routes and ' + aliases.length + ' aliases');
  }
  checks.push(
    "import type { SquareClient } from './square/client.js';",
    'declare const client: SquareClient;',
    'const bank: square.ACHDetails = { routing_number: null };',
    "client.ListInvoices({ location_id: 'example' });",
    '// @ts-expect-error An invoice query needs the location.',
    'client.ListInvoices({});',
    '// @ts-expect-error The request body is required.',
    'client.CreatePayment();',
    '// @ts-expect-error This endpoint does not accept a body.',
    'client.DisableCard("card", {});',
  );
  writeFileSync(join(out, 'consumer.ts'), checks.join('\n'));
  execFileSync('tsc', [...flags, '--noEmit', 'consumer.ts'], { cwd: out, stdio: 'inherit' });
});

test('forge preserves response alternatives, helper collisions and declared request media', async t => {
  const root = mkdtempSync(join(tmpdir(), 'forge media '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const media = (name, schema) => ({ content: { [name]: { schema } } });
  const file = join(root, 'spec.json');
  writeFileSync(file, JSON.stringify({
    openapi: '3.1.0', info: { title: 'Media', version: '1' },
    components: { schemas: {
      Key: { type: 'string' }, Locked: { $ref: '#/components/schemas/Key', const: 'locked' },
      Empty: { type: 'object', properties: {}, additionalProperties: false },
    } },
    paths: {
      '/read/{appendQuery}': { get: {
        operationId: 'read', parameters: [{ name: 'filter', in: 'query', required: true, schema: { type: 'string' } }],
        requestBody: json({ type: 'string' }),
        responses: { 200: json({ type: 'integer' }), 201: json({ type: 'string' }), 204: { description: 'empty' } },
      } },
      '/upload': { post: { operationId: 'upload',
        requestBody: { required: true, ...media('multipart/form-data', { type: 'object', required: ['file'], properties: { file: { type: 'string', format: 'binary' } } }) },
        responses: { 200: media('application/octet-stream', { type: 'string', format: 'binary' }) },
      } },
      '/form': { post: { operationId: 'submit', requestBody: media('application/x-www-form-urlencoded', { type: 'object' }),
        responses: { 200: media('text/plain', { type: 'string' }) } } },
      '/ping': { head: { operationId: 'ping', responses: { 200: { description: 'alive' } } } },
    },
  }));
  execFileSync(process.execPath, [forge, file, root]);
  writeFileSync(join(root, 'consumer.ts'), `
    import type { Locked, Empty } from './types.js';
    import type { MediaClient } from './client.js';
    declare const api: MediaClient;
    const ok: Locked = 'locked';
    // @ts-expect-error sibling const narrows the reference
    const wrong: Locked = 'other';
    // @ts-expect-error empty closed object excludes primitives
    const empty: Empty = 1;
    const read: Promise<number | string | undefined> = api.read('key', { filter: 'name' });
    // @ts-expect-error filter is required
    api.read('key', {});
    // @ts-expect-error upload requires a body
    api.upload();
    const bytes: Promise<ArrayBuffer> = api.upload({ file: new Blob() });
    const head: Promise<undefined> = api.ping();
  `);
  execFileSync('tsc', ['--strict', '--target', 'es2022', '--module', 'commonjs', 'consumer.ts'], { cwd: root });
  const { MediaClient } = compiledClient(root);
  const api = new MediaClient('', 'https://example.invalid');
  const calls = [];
  const replies = [
    Response.json(7), Response.json('value'), new Response(null, { status: 204 }),
    new Response(new Uint8Array([0, 255])), new Response('plain'), new Response(null),
    new Response(null), new Response('bad-json', { headers: { 'Content-Type': 'application/json' } }),
    new Response('private-marker', { status: 422 }), new Response('false', { headers: { 'Content-Type': 'application/demo+json' } }),
  ];
  t.mock.method(globalThis, 'fetch', async (url, init) => { calls.push(new Request(url, init)); return replies.shift(); });
  for (const expected of [7, 'value', undefined]) assert.equal(await api.read('a/b', { filter: 'x+y' }), expected);
  assert.equal(calls[0].url, 'https://example.invalid/read/a%2Fb?filter=x%2By');
  assert.equal(calls[0].body, null);
  assert.equal(calls[0].headers.has('content-type'), false);
  assert.deepEqual(new Uint8Array(await api.upload({ file: new Blob(['ok']) })), new Uint8Array([0, 255]));
  assert.equal(await (await calls[3].formData()).get('file').text(), 'ok');
  assert.equal(await api.submit({ tag: ['a', 'b'], yes: false, count: 0 }), 'plain');
  assert.equal(await calls[4].text(), 'tag=a&tag=b&yes=false&count=0');
  assert.equal(await api.ping(), undefined);
  assert.equal(await api.read('a', { filter: 'x' }), undefined);
  await assert.rejects(api.read('a', { filter: 'x' }), SyntaxError);
  await assert.rejects(api.read('private-marker', { filter: 'x' }), e => e.message.includes('422') && !e.message.includes('private-marker'));
  assert.equal(await api.read('a', { filter: 'x' }), false);
});
test('colliding slugs remain distinct and quoted metadata survives YAML parsing', t => {
  const root = mkdtempSync(join(tmpdir(), 'forge commands '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'spec.json');
  const description = 'Demo: "quoted"\nsecond line';
  const paths = Object.fromEntries(['/same.path', '/same-path', '/same-path-2', '/'].map(path =>
    [path, { get: { summary: description + path, responses: { 204: { description: 'done' } } } }]));
  writeFileSync(file, JSON.stringify({ openapi: '3.1.0', info: { title: 'Demo: API', description, version: '1.0' }, paths }));
  execFileSync(process.execPath, [forge, file, root]);
  const read = name => JSON.parse(execFileSync('python3', ['-c',
    "import json,sys,yaml;print(json.dumps(yaml.safe_load(sys.stdin.read().split('---\\n')[1])))"],
    { input: readFileSync(join(root, name)), encoding: 'utf8' }));
  assert.equal(read('SKILL.md')['api-version'], '1.0');
  assert.match(read('SKILL.md').description, /"quoted"/);
  const names = ['get-same-path', 'get-same-path-2', 'get-same-path-2-2', 'get-root'];
  Object.keys(paths).forEach((path, i) => assert.equal(read('commands/' + names[i] + '.md').description, description + path));
});

test('Square models retain nullable fields and portable documentation', () => {
  const types = readFileSync(new URL('../skills/square/types.ts', import.meta.url), 'utf8');
  assert.match(types, /"routing_number"\?: \(string\) \| null;/);
  assert.doesNotMatch(types, /\]\((entity|api-endpoint|webhook):/);
  assert.match(types, /Represents an `AdjustLoyaltyPoints` response\./);
  assert.match(types, /Represents a `SearchScheduledShifts` request\./);
  const aliases = new Set([...types.matchAll(/^export type (\w+) =/gm)].map(m => m[1]));
  const references = [...types.matchAll(/\{@link (\w+)/g)];
  assert.equal(references.length, 265);
  for (const [, symbol] of references) assert.ok(aliases.has(symbol), symbol);
  assert.equal([...types.matchAll(/\/\* unresolved (?:CurrencyExchange|AppFeeAllocation) \*\//g)].length, 5);
});

test('Square version headers require an actual calendar date', t => {
  const root = mkdtempSync(join(tmpdir(), 'forge-square-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'spec.json');
  const generate = date => {
    writeFileSync(file, JSON.stringify({
      openapi: '3.0.0', info: { title: 'Square', version: '2.0' }, paths: {},
      'x-fern-global-headers': [{ header: 'Square-Version', type: 'literal<"' + date + '">' }],
    }));
    execFileSync(process.execPath, [forge, file, root], { stdio: 'pipe' });
  };
  assert.throws(() => generate('2026-02-29'), /Invalid Square-Version/);
  generate('2024-02-29');
  assert.match(readFileSync(join(root, 'client.ts'), 'utf8'), /Square-Version', "2024-02-29"/);
});

test('portable model comments have resolved references and explicit retirements', () => {
  const entries = JSON.parse(readFileSync(new URL('../fixtures/forge-client-inventory.json', import.meta.url)));
  const expected = { openai: 2, square: 16, stripe: 2, twilio: 1 };
  for (const service of Object.keys(entries)) {
    const source = readFileSync(new URL('../skills/' + service + '/types.ts', import.meta.url), 'utf8');
    const aliases = new Set([...source.matchAll(/^export type (\w+) =/gm)].map(match => match[1]));
    const docs = [...source.matchAll(/\/\*\*([\s\S]*?)\*\/\s*export type (\w+)/g)];
    assert.equal(docs.filter(([,text]) => text.includes('@deprecated')).length, expected[service] ?? 0, service);
    for (const [, text, name] of docs) {
      assert.doesNotMatch(text, /\]\((?:\/|#|http:|https:\/\/api\.stripe\.com#|entity:|webhook:|api-endpoint:)/, name);
      for(const [,symbol] of text.matchAll(/\{@link (\w+)/g)) assert.ok(aliases.has(symbol),name+' references '+symbol);
    }
  }
});

test('JSDoc metadata comes from the schema, including models without descriptions', t => {
  const dir = mkdtempSync(join(tmpdir(),'forge-docs-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,'api.json');
  writeFileSync(file,JSON.stringify({
    openapi:'3.1.0',info:{title:'Example',version:'1'},paths:{},
    components:{schemas:{
      Old:{type:'string',deprecated:true},
      Normal:{type:'string',description:'Example */\n * @deprecated fake\n@internal\nUse @me inline.'},
    }},
  }));
  execFileSync(process.execPath,[forge,file,dir]);
  const source=readFileSync(join(dir,'types.ts'),'utf8');
  assert.match(source,/\/\*\* @deprecated \*\/\nexport type Old/);
  assert.equal(source.match(/@deprecated/g)?.length,1);
  assert.doesNotMatch(source,/@internal|Example \*\//);
  assert.match(source,/Use @me inline/);
});

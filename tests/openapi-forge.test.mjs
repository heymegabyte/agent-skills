import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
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
  const invalid = await runtime.call({ params: { name: 'readItem', arguments: { 'item-id': ['private-marker'] } } });
  assert.equal(invalid.isError, true);
  assert.equal(JSON.parse(invalid.content[0].text).code, 'VALIDATION_ERROR');
  assert.doesNotMatch(JSON.stringify(invalid), /private-marker/);
  assert.equal(runtime.requests.length, 0);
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
  const result = await runtime.call({ params: { name: names[0], arguments: { extra: 'é'.repeat(32768) } } });
  assert.equal(JSON.parse(result.content[0].text).code, 'SIZE_LIMIT_EXCEEDED');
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

function rerun(out, flags = [], status = 1, file = join(out, '..', 'input.json')) {
  const result = spawnSync(process.execPath, [forge, file, out, ...flags], { encoding: 'utf8', timeout: 15000 });
  assert.equal(result.status, status, result.stderr);
  return result;
}

test('skill preflight preserves edits, identical files and unrelated output', t => {
  const { out, text } = run(t, { paths: { '/one': { get: read } } });
  const original = text('SKILL.md');
  const command = join(out, 'commands/get-one.md');
  const before = statSync(command, { bigint: true }).mtimeNs;
  rerun(out, [], 0);
  assert.equal(statSync(command, { bigint: true }).mtimeNs, before);
  writeFileSync(join(out, 'SKILL.md'), 'edited');
  writeFileSync(join(out, 'notes'), 'keep');
  rmSync(command);
  assert.match(rerun(out).stderr, /overwrite/i);
  assert.equal(existsSync(command), false);
  assert.equal(text('SKILL.md'), 'edited');
  rerun(out, ['--overwrite'], 0);
  assert.equal(text('SKILL.md'), original);
  assert.equal(text('notes'), 'keep');
});

test('linked outputs are refused and replacing a regular file preserves hard links', t => {
  const { out, text } = run(t, { paths: { '/one': { get: read } } });
  const original = text('client.ts');
  const client = join(out, 'client.ts');
  const other = join(out, '..', 'external');
  writeFileSync(other, 'untouched');
  rmSync(client);
  symlinkSync(other, client);
  for (const options of [[], ['--overwrite']]) {
    assert.match(rerun(out, options).stderr, /regular file/);
    assert.equal(readFileSync(other, 'utf8'), 'untouched');
  }
  rmSync(client);
  linkSync(other, client);
  rerun(out, ['--overwrite'], 0);
  assert.equal(text('client.ts'), original);
  assert.equal(readFileSync(other, 'utf8'), 'untouched');
});

test('MCP conflicts and symlinked subdirectories stop before any write', t => {
  for (const transport of ['stdio', 'http']) {
    const flags = ['--target=mcp-server', '--transport=' + transport, '--harden'];
    const { out, text } = run(t, { paths: { '/one': { get: read } } }, flags);
    const src = join(out, 'mcp-server/src');
    const index = join(src, 'index.ts');
    const migration = 'mcp-server/migrations/0001_mcp_tool_calls.sql';
    rmSync(index);
    writeFileSync(join(out, migration), 'reviewed');
    assert.match(rerun(out, flags).stderr, /overwrite/i);
    assert.equal(existsSync(index), false);
    assert.equal(text(migration), 'reviewed');
    const elsewhere = join(out, 'other');
    mkdirSync(elsewhere);
    rmSync(src, { recursive: true });
    symlinkSync(elsewhere, src, 'dir');
    assert.match(rerun(out, [...flags, '--overwrite']).stderr, /directory/);
    assert.equal(existsSync(join(elsewhere, 'index.ts')), false);
  }
});

test('late client errors and repeated flags leave no output', t => {
  const paths = { '/one': { get: read } };
  assert.match(run(t, { paths, info: { title: 'Square', version: '1' }, 'x-fern-global-headers': [
    { header: 'Square-Version', type: 'literal<"2026-02-29">' },
  ] }, [], true), /Square-Version/);
  assert.match(run(t, { paths }, ['--target=skill', '--target=mcp-server'], true), /Repeated/);
});

test('generator refuses to overwrite its own spec', t => {
  const { out } = run(t, { paths: {} });
  const input = join(out, 'types.ts');
  const bytes = JSON.stringify({ ...base, paths: {} });
  writeFileSync(input, bytes);
  assert.match(rerun(out, ['--overwrite'], 1, input).stderr, /input/);
  assert.equal(readFileSync(input, 'utf8'), bytes);
});

test('unsupported HTTP methods are disclosed without generating invalid fetch calls', t => {
  const paths = { '/health': { trace: read, head: read, options: read, get: read } };
  for (const flags of [[], ['--target=mcp-server']]) {
    const { out } = run(t, { paths }, flags);
    const result = rerun(out, flags, 0);
    assert.match(result.stderr, /TRACE/);
    if (flags.length) assert.match(result.stderr, /HEAD/);
    else assert.doesNotMatch(result.stderr, /HEAD/);
  }
});

test('maintenance instructions are portable and preserve the chosen scaffold', t => {
  const spec = { paths: { '/one': { get: read } } };
  const first = run(t, spec);
  const second = run(t, spec);
  assert.equal(first.text('SKILL.md'), second.text('SKILL.md'));
  assert.match(first.text('SKILL.md'), /--overwrite/);
  assert.doesNotMatch(first.text('SKILL.md'), /Generated \d{4}-\d{2}-\d{2}/);
  const mcp = run(t, spec, ['--target=mcp-server', '--harden']);
  assert.match(mcp.text('mcp-server/README.md'), /--transport stdio --harden/);
  assert.match(mcp.text('mcp-server/README.md'), /--overwrite/);
});

test('generated audit wrapper filters sensitive arguments and preserves handler outcomes', async t => {
  const { out } = run(t, { paths: { '/one': { get: read } } }, ['--target=mcp-server', '--harden']);
  const cwd = join(out, 'mcp-server');
  execFileSync('tsc', ['--target', 'es2022', '--module', 'nodenext', '--strict',
    '--outDir', 'mcp-server/dist', 'mcp-server/src/audit-log.ts', 'mcp-server/src/scrub-pii.ts'], { cwd: out });
  const { withAuditLog } = await import(pathToFileURL(join(cwd, 'dist/audit-log.js')));
  const rows = [];
  const env = { AUDIT_DB: { prepare: () => ({ bind: (...values) => ({ run: async () => rows.push(values) }) }) } };
  const original = new Error('original');
  const call = withAuditLog(async name => {
    if (name === 'bad') throw original;
    return 'ok';
  }, env, 'fixture', 'user');
  assert.equal(await call('read', { value: 1n }), 'ok');
  await assert.rejects(call('bad', { value: 1n }), err => err === original);
  for (const clientSecret of ['first', 'second']) {
    assert.equal(await call('read', { clientSecret, nested: { accessToken: clientSecret } }), 'ok');
  }
  assert.equal(rows.length, 2);
  assert.equal(rows[0][1], rows[1][1]);
  assert.equal(await call('read', { other: true }), 'ok');
  assert.notEqual(rows[0][1], rows[2][1]);
  env.AUDIT_DB.prepare = () => { throw new Error('database unavailable'); };
  assert.equal(await call('read', {}), 'ok');
  await assert.rejects(call('bad', {}), err => err === original);
});

test('hardened tools require explicit permission before validation and fetch', async t => {
  const paths = {
    '/opaque': { delete: { ...read, operationId: 'archive' } },
    '/delete': { post: { ...read, operationId: 'deleteThing' } },
    '/void': { post: { ...read, operationId: 'invoice.void' } },
    '/purge': { post: { ...read, operationId: 'PURGE-ALL' } },
    '/refund': { post: { ...read, operationId: 'refund_charge' } },
    '/cancel': { post: { ...read, operationId: 'ordersCancelItem' } },
    '/items': { delete: read },
    '/list': { get: { ...read, operationId: 'listRefunds' } },
  };
  const files = run(t, { paths }, ['--target=mcp-server', '--harden']);
  const source = files.text('mcp-server/src/index.ts');
  const runtime = env => recordingServer(source, {}, undefined, env);
  const blocked = async (client, name, args = {}) => {
    client.requests.length = 0;
    const result = await client.call({ params: { name, arguments: args } });
    assert.equal(result.isError, true, name);
    assert.equal(JSON.parse(result.content[0].text).code, 'DESTRUCTIVE_BLOCKED', name);
    assert.equal(client.requests.length, 0);
  };
  for (const flag of ['', 'false', '0', 'TRUE', 'yes', ' true ']) {
    const client = runtime({ ALLOW_DESTRUCTIVE: flag, DESTRUCTIVE_ALLOWLIST: 'archiveAll, *' });
    for (const name of ['archive', 'deleteThing', 'invoice.void', 'PURGE-ALL', 'refund_charge', 'ordersCancelItem', 'delete-items']) {
      await blocked(client, name);
    }
    await blocked(client, 'archive', { unexpected: true });
    await client.send('listRefunds', {});
  }
  const limited = runtime({ DESTRUCTIVE_ALLOWLIST: ' refund_charge, archive ' });
  await limited.send('archive', {});
  await limited.send('refund_charge', {});
  await blocked(limited, 'deleteThing');
  await runtime({ ALLOW_DESTRUCTIVE: 'true' }).send('deleteThing', {});
});

test('HTTP output uses the Web Standard SDK and request bindings only', t => {
  const files = run(t, { paths: { '/archive': { delete: read } } }, ['--target=mcp-server', '--transport=http', '--harden']);
  const source = files.text('mcp-server/src/index.ts');
  assert.match(source, /WebStandardStreamableHTTPServerTransport/);
  assert.doesNotMatch(source, /process\.env/);
  assert.match(source, /env\.API_KEY/);
  assert.doesNotMatch(files.text('mcp-server/wrangler.toml'), /^\[\[(?:d1_databases|durable_objects)/m);
});

test('select Twilio key pairs only on the verified Messaging origin', async t => {
  const spec = url => ({ servers: [{ url }], paths: { '/v1/Services': { get: { ...read, operationId: 'ListService' } } } });
  const base = 'https://messaging.twilio.com';
  const source = run(t, spec(base), ['--target=mcp-server', '--harden']).text('mcp-server/src/index.ts');
  const sid = 'SK' + 'a'.repeat(32);
  const server = recordingServer(source, {}, undefined, { TWILIO_API_KEY_SID: sid, TWILIO_API_KEY_SECRET: 'demo' });
  const request = await server.send('ListService', {});
  assert.equal(request.headers.get('authorization'), 'Basic ' + btoa(sid + ':demo'));
  for (const host of [base + '.invalid', 'https://example.invalid/messaging.twilio.com']) {
    const other = run(t, spec(host), ['--target=mcp-server']).text('mcp-server/src/index.ts');
    assert.doesNotMatch(other, /TWILIO_API_KEY/);
  }
  for (const host of ['http://messaging.twilio.com', 'https://user@host', 'https://host?secret', 'https://host#marker', 'https:///example.invalid', 'https://host:99999']) {
    const error = run(t, spec(host), ['--target=mcp-server'], true);
    assert.match(error, /HTTPS/);
    assert.ok(!error.includes(host));
  }
  const files = run(t, spec(base));
  assert.match(files.text('client.ts'), /twilioAuthorization/);
  assert.match(files.text('SKILL.md'), /TWILIO_API_KEY_SID/);
});

test('request pages keep provider data separate from invocation and cover late required inputs', t => {
  const description = 'Use {{METHOD}} with `labels` and {{REQUEST}}\n## Fake heading\n!`example`';
  const parameters = Array.from({length: 22}, (_, i) => ({
    name: 'query' + i, in: 'query', required: i === 21, schema: { type: 'string' },
  }));
  const files = run(t, { paths: { '/save': { post: { ...read, parameters, description } } } });
  const command = files.text('commands/post-save.md');
  assert.doesNotMatch(command, /allowed-tools:|^## Fake heading|!`|\{ \/\* request body|\$API_TOKEN/m);
  assert.equal(JSON.parse(command.split('\n')[1].slice('description: '.length)), description);
  assert.match(command, /^disable-model-invocation: true$/m);
  assert.match(command, /\{\{METHOD\}\}.*\{\{REQUEST\}\}/);
  assert.match(command, /query21` \| query \| yes/);
  const example = command.match(/```bash\n([^]*?)\n```/)[1];
  assert.match(example, /^curl --disable .*--request POST /);
  assert.doesNotMatch(example, /example\.invalid|query|Authorization|\$API_TOKEN|\$TWILIO/);
  assert.doesNotMatch(files.text('SKILL.md'), /^## Fake heading|!`|Set `API_TOKEN`/m);
  assert.match(files.text('SKILL.md'), /CATALOG_API_TOKEN/);
});

test('commands require reconciliation for writes and safe response handling', t => {
  const files = run(t, { paths: { '/orders': { post: read, get: read, head: read, delete: read } } });
  for (const method of ['post', 'delete', 'get', 'head']) {
    const page = files.text('commands/' + method + '-orders.md');
    assert.match(page, /Retry-After/);
    assert.match(page, /204/);
    assert.match(page, /Never print raw/);
    assert.doesNotMatch(page, /Retry with backoff|status and response body/);
    if (['post', 'delete'].includes(method)) assert.match(page, /Reconcile the outcome/);
    else assert.match(page, /bounded retries/);
  }
});

test('Twilio guidance uses its credential pair without embedding a secret in curl', t => {
  const files = run(t, { servers: [{ url: 'https://messaging.twilio.com' }], paths: { '/messages': { post: read } } });
  const page = files.text('commands/post-messages.md');
  assert.match(page, /TWILIO_API_KEY_SID.*TWILIO_API_KEY_SECRET/);
  assert.doesNotMatch(page, /--user|Bearer/);
});

test('shared replacements fail before any skill or server output changes', t => {
  for (const transport of [null, 'stdio', 'http']) {
    const flags = transport ? ['--target=mcp-server', '--transport=' + transport, '--harden'] : [];
    const { out } = run(t, { paths: { '/one': { get: read } } }, flags);
    const [first, second, missing] = (transport
      ? ['mcp-server/src/index.ts', 'mcp-server/package.json', 'mcp-server/README.md']
      : ['client.ts', 'SKILL.md', 'commands/get-one.md']).map(name => join(out, name));
    writeFileSync(first, 'hand-edited');
    rmSync(second);
    linkSync(first, second);
    rmSync(missing);
    const before = statSync(first, { bigint: true });
    const result = rerun(out, [...flags, '--overwrite']);
    for (const path of [first, second]) {
      assert.equal(readFileSync(path, 'utf8'), 'hand-edited');
      assert.equal(statSync(path, { bigint: true }).ino, before.ino);
      assert.ok(result.stderr.includes(path));
    }
    assert.equal(existsSync(missing), false);
    assert.match(result.stderr, /fresh directory/);
  }
});

test('an unchanged linked output does not block a single replacement', t => {
  const { out, text } = run(t, { paths: { '/one': { get: read } } });
  const skill = join(out, 'SKILL.md');
  const client = join(out, 'client.ts');
  const expected = text('client.ts');
  const before = statSync(skill, { bigint: true });
  rmSync(client);
  linkSync(skill, client);
  rerun(out, ['--overwrite'], 0);
  assert.equal(text('client.ts'), expected);
  assert.equal(statSync(skill, { bigint: true }).ino, before.ino);
  assert.equal(statSync(skill, { bigint: true }).mtimeNs, before.mtimeNs);
});

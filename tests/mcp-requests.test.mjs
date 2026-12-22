import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recordingServer } from './recording-server.mjs';
import test from 'node:test';
import { z } from 'zod';
import { inspectServer } from '../bin/lib/mcp-tool-surface.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../mcp-servers/', import.meta.url));
const read = path => readFileSync(path, 'utf8');

function sample(field) {
  if (field instanceof z.ZodOptional || field instanceof z.ZodNullable) return sample(field.unwrap());
  if (field instanceof z.ZodEnum) return field.options[0];
  if (field instanceof z.ZodNumber) return field.safeParse(0).success ? 0 : (field.minValue ?? 0) + 1;
  if (field instanceof z.ZodString && field.isEmail) return 'sample@example.invalid';
  if (field instanceof z.ZodBoolean) return false;
  if (field instanceof z.ZodArray) return [sample(field.element), sample(field.element)];
  if (field instanceof z.ZodRecord) return { example: 'a+b & c', count: 0, active: false };
  if (field instanceof z.ZodObject) return Object.fromEntries(Object.entries(field.shape).map(([k, v]) => [k, sample(v)]));
  return 'a+b & c';
}

const arrays = new Set(['post-emails-batch', 'patch-contacts-contact-id-topics', 'update_org_group_members']);
const registry = JSON.parse(read(root + '_registry.json'));
for (const { name: server, toolCount } of registry.servers) {
  const provider = server.replace(/(-hardened)?-mcp$/, '');
  if (!['bitwarden', 'github', 'openai', 'posthog', 'resend', 'square', 'stripe', 'twilio'].includes(provider)) continue;
  test(server + ' constructs ' + toolCount + ' offline requests', async t => {
    const dir = root + server;
    const report = inspectServer(dir);
    assert.equal(report.tools.length, toolCount);
    assert.ok(JSON.parse(read(dir + '/mcp-server/tsconfig.json')).compilerOptions.types.includes('node'));
    const source = read(dir + '/mcp-server/src/index.ts');
    let reply = () => Response.json({ ok: true });
    const pair = { TWILIO_API_KEY_SID: 'SK' + 'a'.repeat(32), TWILIO_API_KEY_SECRET: 'private-marker' };
    const runtime = recordingServer(source, {}, () => reply(), provider === 'twilio' ? pair : {});
    const bounded = server !== 'posthog-hardened-mcp';
    if (bounded) {
      assert.equal(read(dir + '/mcp-server/src/mcp-error-response.ts'), read(root + '../template/utils/mcp-error-response.ts'));
      assert.equal(source.match(/return await mcpFetch\(/g)?.length, report.tools.length + report.disabled.length);
      assert.equal(source.match(/signal: AbortSignal.timeout\(30_000\)/g)?.length, report.tools.length + report.disabled.length);
    }
    const dispatches = source.match(/\bfetch\(url, \{/g)?.length ?? 0;
    assert.ok(dispatches > 0);
    assert.equal(source.match(/redirect: 'error'/g)?.length, dispatches);
    assert.equal(source.match(/credentials: 'omit'/g)?.length, dispatches);
    assert.doesNotMatch(source, /https:\/\/api\.stripe\.com\/\//);
    const built = server === 'resend-mcp' ? recordingServer(read(dir + '/mcp-server/dist/index.js')) : null;
    const docs = read(root + '../skills/' + provider + '/references/operations.md');
    const routes = [...docs.matchAll(/^- `\w+` · `([A-Z]+) ([^`]+)`/gm)];
    const client = read(root + '../skills/' + provider + '/client.ts');
    const origin = provider === 'posthog' ? 'https://us.posthog.com' : client.match(/baseUrl: string = "([^"]+)"/)[1].replace(/\/$/, '');
    for (const helper of ['fields', 'multipart']) {
      const fn = helper === 'fields' ? 'requestFields' : 'requestParts';
      if (source.includes('function ' + fn)) assert.ok(source.includes(read(root + '../forge-templates/mcp-' + helper + '.ts.tpl')));
    }
    const errors = [];
    for (const { name, schema } of report.tools) {
      try {
        const args = sample(runtime.parsers[schema]);
        if (provider === 'stripe' && 'metadata' in args) args.metadata = { active: false, note: 'a&b' };
        if (arrays.has(name)) {
          args.body = name === 'update_org_group_members' ? ['a', 'b'] : [{ id: 'a' }, { id: 'b' }];
          await assert.rejects(runtime.send(name, { ...args, body: { wrong: true } }));
        }
        if (name === 'post-emails-batch') await assert.rejects(runtime.send(name, { body: Array(101).fill({}) }));
        if (name === 'orgs/get') await assert.rejects(runtime.send(name, {}));
        if (name === 'createFile') args.body = { file: { filename: 'a.jsonl', base64: 'e30K' }, purpose: 'batch' };
        if (name === 'patch-emails-email-id') args.scheduled_at = '2030-01-01T00:00:00Z';
        if (bounded) {
          const check = async (input, code, count) => {
            runtime.requests.length = 0;
            const result = await runtime.call({ params: { name, arguments: input } });
            assert.equal(runtime.requests.length, count);
            assert.equal(result.isError, true);
            assert.equal(JSON.parse(result.content[0].text).code, code);
            assert.doesNotMatch(JSON.stringify(result), /private-marker/);
          };
          reply = () => Response.redirect('https://example.invalid/private-marker', 307);
          await check(args, 'HTTP_ERROR', 1);
          reply = () => Response.json({ detail: 'private-marker' }, { status: 429 });
          await check(args, 'HTTP_ERROR', 1);
          reply = () => { throw new Error('private-marker'); };
          await check(args, 'FETCH_ERROR', 1);
          reply = () => new Response('private-marker');
          await check(args, 'INVALID_JSON', 1);
          await check(['private-marker'], 'VALIDATION_ERROR', 0);
          if (server.endsWith('-hardened-mcp')) {
            await check({ 'private-marker': true }, 'VALIDATION_ERROR', 0);
            await check({ 'private-marker': 'é'.repeat(32768) }, 'SIZE_LIMIT_EXCEEDED', 0);
          }
          reply = () => Response.json({ ok: true });
        }
        const req = await runtime.send(name, args);
        if (provider === 'twilio') {
          const encoded = Buffer.from(pair.TWILIO_API_KEY_SID + ':' + pair.TWILIO_API_KEY_SECRET).toString('base64');
          assert.equal(req.headers.get('authorization'), 'Basic ' + encoded);
        }
        assert.equal(req.redirect, 'error');
        assert.equal(req.credentials, 'omit');
        assert.equal(new URL(req.url).protocol, 'https:');
        const url = new URL(req.url);
        const pathArgs = { project_id: 'project', environment_id: 'environment', ...args };
        const route = routes.find(([, method, path]) => method === req.method &&
          origin + path.replace(/\{(\w+)\}/g, (_, key) => encodeURIComponent(pathArgs[key])) === url.origin + url.pathname);
        assert.ok(route, req.method + ' ' + url.origin + url.pathname + ' absent from local operations');
        if (built) {
          const compiled = await built.send(name, args);
          assert.equal(compiled.redirect, 'error');
          assert.equal(compiled.credentials, 'omit');
          assert.equal(compiled.method, req.method);
          assert.equal(compiled.url, req.url);
          assert.equal(await compiled.text(), await req.clone().text());
        }
        assert.doesNotMatch(url.pathname, /\/\/|%7B|%7D|undefined/i);
        assert.doesNotMatch(url.searchParams.toString(), /%5Bobject\+Object%5D/);
        if (name === 'listPaginatedFineTuningJobs') assert.equal(url.searchParams.get('metadata[example]'), 'a+b & c');
        const media = req.headers.get('content-type') ?? '';
        if (req.method === 'GET' || (provider === 'stripe' && req.method === 'DELETE')) {
          assert.equal(req.body, null);
          if (provider === 'stripe' && args.expand) assert.equal(url.searchParams.get('expand[1]'), args.expand[1]);
        } else if (name === 'createFile') {
          const form = await req.formData();
          assert.equal(form.get('purpose'), 'batch');
          assert.equal(form.get('file').name, 'a.jsonl');
          assert.equal(await form.get('file').text(), '{}\n');
        } else if (['twilio', 'stripe'].includes(provider) && req.body) {
          assert.match(media, /^application\/x-www-form-urlencoded/);
          const form = new URLSearchParams(await req.text());
          if (provider === 'stripe' && args.metadata) assert.equal(form.get('metadata[active]'), 'false');
          if (args.UseCaseCategories) assert.deepEqual(form.getAll('UseCaseCategories'), args.UseCaseCategories);
        } else if (args.body && typeof args.body === 'object') {
          assert.deepEqual(await req.json(), args.body);
        } else if (name === 'patch-emails-email-id') {
          assert.deepEqual(await req.json(), { scheduled_at: args.scheduled_at });
        } else if (req.body) {
          const body = await req.json();
          if (args.body) assert.equal(body.body, args.body);
          for (const [, key] of route[2].matchAll(/\{(\w+)\}/g)) assert.ok(!Object.hasOwn(body, key), key + ' leaked from path');

        }
      } catch (err) { errors.push(name + ' ' + err.message); }
    }
    if (errors.length) t.diagnostic(errors.length + ' failures. ' + errors.slice(0, 4).join('\n'));
    assert.equal(errors.length, 0);
  });
}

test('freshly forged handlers preserve root values, queries, forms and uploads', async t => {
  const tmp = mkdtempSync(join(tmpdir(), 'mcp requests '));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const spec = join(tmp, 'spec.json');
  const string = { type: 'string' };
  const tags = { type: 'array', items: string };
  const operation = (operationId, schema, media = 'application/json') => ({
    operationId, parameters: [{ in: 'query', name: 'tag', schema: tags }],
    requestBody: { required: true, content: { [media]: { schema } } }, responses: {},
  });
  writeFileSync(spec, JSON.stringify({
    openapi: '3.1.0', info: { title: 'Local', version: '1' }, servers: [{ url: 'https://example.invalid/api/' }],
    components: { schemas: { Labels: tags } },
    paths: {
      '/items/{item-id}': { post: operation('labels', { $ref: '#/components/schemas/Labels' }) },
      '/inline': { post: operation('inline', { type: 'object', properties: { body: string } }) },
      '/scalar': { post: operation('scalar', { type: 'boolean' }) },
      '/form': { post: operation('form', { type: 'object', properties: { value: tags } }, 'application/x-www-form-urlencoded') },
      '/upload': { post: operation('upload', { type: 'object', required: ['file'],
        properties: { file: { type: 'string', format: 'binary' } } }, 'multipart/form-data') },
      '/read': { get: operation('read', string) },
    },
  }));
  function forge(...flags) {
    execFileSync(process.execPath, [root + '../bin/forge-skill-from-openapi.mjs', spec, tmp, '--target', 'mcp-server', ...flags]);
    return read(join(tmp, 'mcp-server/src/index.ts'));
  }
  const source = forge();
  const helperFile = join(tmp, 'mcp-server/src/mcp-error-response.ts');
  const helpers = await import(pathToFileURL(helperFile).href);
  const { send } = recordingServer(source, helpers);
  const req = await send('labels', { 'item-id': 'a/b', tag: ['one', 'two'], body: ['ok'] });
  assert.equal(req.url, 'https://example.invalid/api/items/a%2Fb?tag=one&tag=two');
  assert.deepEqual(await req.json(), ['ok']);
  await assert.rejects(send('labels', { 'item-id': 'abc' }));
  assert.deepEqual(await (await send('inline', { body: 'a' })).json(), { body: 'a' });
  assert.equal(await (await send('scalar', { body: false })).json(), false);
  assert.equal((await send('read', {})).body, null);
  assert.equal(await (await send('form', { value: ['a+b', '&'] })).text(), 'value=a%2Bb&value=%26');
  const upload = await send('upload', { file: { filename: 'demo.txt', base64: 'aGk=' } });
  assert.equal(await (await upload.formData()).get('file').text(), 'hi');
  const hardened = forge('--harden', '--overwrite');
  assert.deepEqual(JSON.parse(read(join(tmp, 'mcp-server/tsconfig.json'))).compilerOptions.types, ['node']);
  assert.doesNotMatch(read(join(tmp, 'mcp-server/src/audit-log.ts')), /D1Database|\bany\b/);
  for (const candidate of [source, hardened]) {
    assert.match(candidate, /import .*mcpFetch.* from '.\/mcp-error-response.js'/);
    for (const [status, code] of [[200, 'INVALID_JSON'], [503, 'HTTP_ERROR']]) {
      const { call } = recordingServer(candidate, helpers, () => new Response('private detail', { status }));
      const result = await call({ params: { name: 'read', arguments: {} } });
      assert.equal(result.isError, true);
      assert.equal(JSON.parse(result.content[0].text).code, code);
      assert.doesNotMatch(result.content[0].text, /private detail/);
    }
  }
  assert.match(hardened, /requestParts\(bodyPayload/);
  assert.match(read(join(tmp, 'mcp-server/src/mcp-error-response.ts')), /export function mcpOk/);
});

for (const name of ['twilio-mcp', 'twilio-hardened-mcp']) {
  test(name + ' selects a complete pair or OAuth and rejects partial configuration', async () => {
    const source = read(root + name + '/mcp-server/src/index.ts');
    assert.ok(source.includes(read(root + '../forge-templates/mcp-twilio-auth.ts.tpl')));
    const client = env => recordingServer(source, {}, undefined, env);
    const sid = 'SK' + '1'.repeat(32);
    for (const env of [{}, { TWILIO_API_KEY_SID: sid, API_KEY: 'fallback' },
      { TWILIO_API_KEY_SECRET: 'private-marker', TWILIO_ACCESS_TOKEN: 'fallback' },
      { TWILIO_API_KEY_SID: 'bad', TWILIO_API_KEY_SECRET: 'private-marker' }]) {
      const server = client(env);
      const result = await server.call({ params: { name: 'ListService', arguments: {} } });
      assert.equal(result.isError, true);
      assert.equal(server.requests.length, 0);
      assert.doesNotMatch(JSON.stringify(result), /private-marker|fallback/);
    }
    for (const field of ['TWILIO_ACCESS_TOKEN', 'API_KEY']) {
      const req = await client({ [field]: 'oauth-fixture' }).send('ListService', {});
      assert.equal(req.headers.get('authorization'), 'Bearer oauth-fixture');
    }
    const req = await client({ API_KEY: 'fallback', TWILIO_API_KEY_SID: sid, TWILIO_API_KEY_SECRET: 'synthetic' }).send('ListService', {});
    assert.equal(req.headers.get('authorization'), 'Basic ' + btoa(sid + ':synthetic'));
  });
}

for (const name of ['posthog-mcp', 'posthog-hardened-mcp']) {
  test(name + ' rejects malformed origins before sending a request', async () => {
    const source = read(root + name + '/mcp-server/src/index.ts');
    const args = name === 'posthog-mcp' ? { environment_id: 'example' } : {};
    const valid = recordingServer(source, {}, undefined, { POSTHOG_HOST: 'https://eu.posthog.com/', API_KEY: 'fixture' });
    const request = await valid.send('environments_dashboards_list', args);
    assert.equal(new URL(request.url).origin, 'https://eu.posthog.com');
    for (const host of ['http://example.invalid', 'https://user@example.invalid', 'https://example.invalid?', 'https://example.invalid#marker', 'https:///example.invalid', 'https://example.invalid/path']) {
      const runtime = recordingServer(source, {}, undefined, { POSTHOG_HOST: host, API_KEY: 'fixture' });
      const result = await runtime.call({ params: { name: 'environments_dashboards_list', arguments: args } });
      assert.equal(result.isError, true);
      assert.equal(runtime.requests.length, 0);
      assert.ok(!JSON.stringify(result).includes(host));
    }
  });
}

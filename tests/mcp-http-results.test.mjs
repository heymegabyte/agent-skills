import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { inspectServer } from '../bin/lib/mcp-tool-surface.mjs';
import { recordingServer } from './recording-server.mjs';

function sample(field) {
  if (field instanceof z.ZodEnum) return field.options[0];
  if (field instanceof z.ZodNumber) return 1;
  if (field instanceof z.ZodBoolean) return false;
  if (field instanceof z.ZodArray) return [sample(field.element), sample(field.element)];
  if (field instanceof z.ZodUnknown || field instanceof z.ZodRecord || field instanceof z.ZodObject) return {};
  if (field instanceof z.ZodString) return field.isEmail ? 'sample@example.invalid' : 'sample';
  assert.fail('Missing fixture for ' + field.constructor.name);
}

const counts = { bitwarden: 28, github: 57, openai: 12, resend: 83, square: 50, stripe: 37, twilio: 58 };
for (const [provider, count] of Object.entries(counts)) {
  for (const variant of ['-mcp', '-hardened-mcp']) test(provider + variant + ' HTTP results for ' + count + ' tools', async () => {
    const root = new URL('../mcp-servers/' + provider + variant + '/', import.meta.url);
    const bindings = inspectServer(fileURLToPath(root)).tools;
    const schemas = new Map(bindings.map(({ name, schema }) => [name, schema]));
    let response;
    const server = recordingServer(readFileSync(new URL('mcp-server/src/index.ts', root), 'utf8'), {}, () => response, { TWILIO_ACCESS_TOKEN: 'fixture' });
    const { tools } = await server.list({});
    assert.equal(tools.length, count);
    assert.equal(new Set(tools.map(tool => tool.name)).size, count);
    const failures = [];
    for (const { name, inputSchema } of tools) {
      const args = name === 'createFile'
        ? { body: { file: { filename: 'fixture.jsonl', base64: 'e30K' }, purpose: 'batch' } }
        : Object.fromEntries((inputSchema.required ?? []).map(key =>
          [key, sample(server.parsers[schemas.get(name)].shape[key])]));
      for (const status of [200, 204, 205, 299, 300, 404, 429, 503]) {
        // Keep the payload shape independent of HTTP status.
        const payload = { name, detail: { preserved: true } };
        response = [204, 205].includes(status) ? new Response(null, { status }) : Response.json(payload, { status });
        server.requests.length = 0;
        const result = await server.call({ params: { name, arguments: args } });
        assert.equal(server.requests.length, 1, name);
        assert.equal(result.content.length, 1, name);
        assert.equal(result.content[0].type, 'text', name);
        const expected = status >= 300 ? { code: 'HTTP_ERROR', status, message: 'HTTP ' + status }
          : [204, 205].includes(status) ? {} : payload;
        assert.deepEqual(JSON.parse(result.content[0].text), expected, name);
        if ((result.isError ?? false) !== (status >= 300)) failures.push([name, status]);
      }
    }
    assert.deepEqual(failures, [], provider + ' mismatched flags: ' + failures.length +
      ', first ' + JSON.stringify(failures[0]));
  });
}

test('a deadline remains effective after headers while waiting for body data', { timeout: 3000 }, async () => {
  const source = readFileSync(new URL('../mcp-servers/github-hardened-mcp/mcp-server/src/index.ts', import.meta.url), 'utf8');
  const deadline = new AbortController();
  let seconds;
  let reading = false;
  const server = recordingServer(source, {
    AbortSignal: { timeout(ms) { seconds = ms / 1000; return deadline.signal; } },
  }, request => new Response(new ReadableStream({
    pull(controller) {
      reading = true;
      request.signal.addEventListener('abort', () => controller.error(new Error('private-marker')), { once: true });
      deadline.abort();
    },
  }, { highWaterMark: 0 })));
  const result = await server.call({ params: { name: 'repos/get', arguments: { owner: 'example', repo: 'demo' } } });
  assert.equal(seconds, 30);
  assert.equal(reading, true);
  assert.equal(result.isError, true);
  assert.equal(JSON.parse(result.content[0].text).code, 'FETCH_ERROR');
  assert.doesNotMatch(JSON.stringify(result), /private-marker/);
});

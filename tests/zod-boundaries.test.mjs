import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

const template = new URL('../template/utils/zod-validate.ts', import.meta.url);
const request = (method, body, query = '') => new Request('https://example.invalid/' + query, { method, body });

test('Node loads the unmodified template with the installed default Zod', async () => {
  const { safeBoundary } = await import(template);
  const { z } = await import('zod');
  assert.deepEqual(safeBoundary(z.string(), 'ok'), { success: true, data: 'ok', error: null });
});

for (const version of ['v3', 'v4']) {
  test('classic Zod ' + version, async t => {
    const { z } = await import('zod/' + version);
    const target = template.href + '?' + version;
    // Resolve only this template's peer import against the selected major.
    const hooks = registerHooks({
      resolve(specifier, context, next) {
        return next(context.parentURL === target && specifier === 'zod' ? 'zod/' + version : specifier, context);
      },
    });
    const api = await import(target).finally(() => hooks.deregister());

    await t.test('preserve typed successes, defaults and transformations', () => {
      const schema = z.object({ n: z.string().transform(Number) });
      assert.deepEqual(api.safeBoundary(schema, { n: '7' }), { success: true, data: { n: 7 }, error: null });
      assert.deepEqual(api.validateResponse(schema, { n: '4', extra: true }), { n: 4 });
      assert.deepEqual(api.validateEnv(z.object({ flag: z.boolean().default(false) }), {}), { flag: false });
    });

    await t.test('wait for async refinements and transforms', async () => {
      const schema = z.string().refine(async s => s.length > 2).transform(async s => s.toUpperCase());
      for (const method of ['POST', 'PUT', 'PATCH', 'OPTIONS']) {
        const input = request(method, '"abc"', '?q=wrong');
        assert.equal(await api.validateRequest(schema, input), 'ABC');
        assert.equal(input.bodyUsed, true);
      }
      await assert.rejects(api.validateRequest(schema, request('POST', '"x"')), api.RequestValidationError);
    });

    await t.test('missing, malformed and already read bodies have real error causes', async () => {
      const consumed = request('POST', '"ok"');
      await consumed.text();
      for (const input of [consumed, request('POST'), request('PUT', '{'), request('OPTIONS', '{', '?q=x')]) {
        await assert.rejects(api.validateRequest(z.unknown(), input, { schemaName: 'Edit' }), error => {
          assert.ok(error instanceof api.RequestValidationError);
          assert.equal(error.source, 'body');
          assert.equal(error.schemaName, 'Edit');
          assert.equal(error.cause, error.zodError);
          assert.ok(error.cause instanceof z.ZodError);
          assert.equal(error.cause.issues[0].code, 'custom');
          return true;
        });
      }
    });

    await t.test('preserve repeated, blank, decoded and missing query values', async () => {
      const repeated = z.array(z.string());
      const query = '?q=a+b&q=&q=%26&tag=single&=blank';
      for (const method of ['GET', 'HEAD', 'DELETE', 'OPTIONS']) {
        const input = request(method, undefined, query);
        const all = await api.validateRequest(z.object({ q: repeated, tag: z.string() }), input);
        assert.deepEqual(all, { q: ['a b', '', '&'], tag: 'single' });
        assert.deepEqual(await api.validateRequest(repeated, input, { queryKey: 'q' }), all.q);
        assert.equal(await api.validateRequest(z.string(), input, { queryKey: '' }), 'blank');
        assert.equal(await api.validateRequest(z.null(), input, { queryKey: 'missing' }), null);
        await assert.rejects(api.validateRequest(z.string(), input, { queryKey: 'q' }), { source: 'query' });
      }
    });

    await t.test('avoid leaking custom issues through diagnostics', async () => {
      const privateText = 'private-value-for-test';
      const schema = z.object({ PORT: z.string().refine(() => false, privateText) });
      const input = { PORT: privateText };
      const logs = [];
      const logger = t.mock.method(console, 'error', (...args) => logs.push(args));
      try {
        const result = api.safeBoundary(schema, input);
        assert.equal(result.success, false);
        assert.equal(result.data, null);
        assert.ok(result.error instanceof z.ZodError);
        assert.equal(logs.length, 0);
        api.safeBoundary(schema, input, { logErrors: true });
        assert.equal(logs.length, 1);
        assert.ok(!JSON.stringify(logs).includes(privateText));
      } finally {
        logger.mock.restore();
      }
      const check = (ErrorType, name) => error => {
        assert.ok(error instanceof ErrorType);
        assert.equal(error.schemaName, name);
        assert.equal(error.cause, error.zodError);
        assert.equal(error.cause.issues[0].message, privateText);
        assert.ok(!error.message.includes(privateText));
        if (name === 'WorkerEnv') assert.match(error.message, /PORT/);
        return true;
      };
      assert.throws(() => api.validateResponse(schema, input, { schemaName: 'Response' }), check(api.ResponseValidationError, 'Response'));
      assert.throws(() => api.validateEnv(schema, input), check(api.EnvValidationError, 'WorkerEnv'));
      await assert.rejects(api.validateRequest(schema, request('POST', JSON.stringify(input)), { schemaName: 'Payload' }),
        check(api.RequestValidationError, 'Payload'));
    });
  });
}

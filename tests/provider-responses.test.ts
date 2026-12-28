import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { parseProviderJson } from '../bin/evidence-gated-deliberation.ts';
import { createLocalClaudeDeliberation } from '../bin/local-claude-deliberation.ts';
import { createModelDeliveryVerification, deliveryVerdictSchema } from '../bin/model-delivery-verification.ts';

const pass = { passed: true, blockers: [] };
const valid = JSON.stringify(pass);
const privateError = (error: unknown) => error instanceof Error && !String(error.stack).includes('PRIVATE') && !error.cause;

test('provider JSON preserves literal punctuation and independent nested names', () => {
  const data = [{ a: '":{}\\' }, { a: 2 }];
  assert.deepEqual(parseProviderJson('```json\n' + JSON.stringify(data) + '\n```'), data);
  assert.deepEqual(parseProviderJson(valid), pass);
});

test('invalid JSON diagnostics omit provider data', () => {
  assert.throws(() => parseProviderJson('PRIVATE invalid'), privateError);
});

test('provider JSON rejects duplicate decoded names and number overflow', () => {
  for (const raw of ['{"passed":false,"pa\\u0073sed":true}', '[{"a":1,"a":2}]', '1e999']) {
    assert.throws(() => parseProviderJson(raw), privateError);
  }
});

test('Claude checks the original submitted schema and keeps failures private', async (t) => {
  const checkout = mkdtempSync(join(tmpdir(), 'provider-test-'));
  t.after(() => rmSync(checkout, { recursive: true, force: true }));
  const subscriptionLauncher = join(checkout, 'launcher');
  const jsonSchema = structuredClone(deliveryVerdictSchema);
  const run = createLocalClaudeDeliberation({ checkout, subscriptionLauncher, jsonSchema });
  const envelope = { type: 'result', subtype: 'success', is_error: false, session_id: 'fixture' };
  function fixture(payload: string | number[]) {
    writeFileSync(subscriptionLauncher, [
      '#!/usr/bin/env node',
      'const args = process.argv.slice(2)',
      "if (args[0] !== 'claude' || !args.includes('--no-session-persistence') || args[args.indexOf('--tools') + 1] !== '') process.exit(2)",
      "let input = ''; process.stdin.on('data', chunk => input += chunk)",
      "process.stdin.on('end', () => { if (input !== 'review') process.exit(3); process.stdout.write(Buffer.from(" + JSON.stringify(payload) + ")) })",
    ].join('\n'), { mode: 0o700 });
  }
  fixture(JSON.stringify({ ...envelope, structured_output: pass }));
  assert.equal((await run('claude', 'review')).output, valid);
  jsonSchema.additionalProperties = true;
  for (const structured_output of [null, [], {}, { ...pass, PRIVATE: true }, { ...pass, blockers: [1] }]) {
    fixture(JSON.stringify({ ...envelope, structured_output }));
    await assert.rejects(run('claude', 'review'), privateError);
  }
  fixture('PRIVATE malformed');
  await assert.rejects(run('claude', 'review'), privateError);
  fixture([...Buffer.from(JSON.stringify({ ...envelope, result: 'X' })).map(byte => byte === 88 ? 255 : byte)]);
  await assert.rejects(createLocalClaudeDeliberation({ checkout, subscriptionLauncher })('claude', 'review'), privateError);
  assert.throws(() => createLocalClaudeDeliberation({ checkout, subscriptionLauncher, timeoutMs: 2 ** 31 }));
});

const input = { contract: { contractDigest: 'fixture', artifacts: [], nodes: [] }, executions: [] } as unknown as Parameters<ReturnType<typeof createModelDeliveryVerification>>[0];

test('custom reviewers obey the same verdict contract', async () => {
  let output = valid;
  const verify = createModelDeliveryVerification({
    families: ['claude'], evidence: async () => ({ file: 'source', empty: '' }),
    provider: async () => ({ launcher: 'approved:fixture', sessionId: 'session', output }),
  });
  assert.equal((await verify(input)).passed, true);
  for (output of [JSON.stringify({ ...pass, PRIVATE: true }), '{"passed":false,"blockers":[]}', '{"passed":true,"blockers":[" "]}']) {
    await assert.rejects(verify(input), privateError);
  }
});

test('empty evidence stops review before invocation', async () => {
  let calls = 0;
  const verify = createModelDeliveryVerification({
    families: ['claude'], evidence: async () => ({ file: '  ' }),
    provider: async () => { calls++; return { launcher: 'approved:fixture', sessionId: 'session', output: valid }; },
  });
  await assert.rejects(verify(input), /evidence/);
  assert.equal(calls, 0);
});

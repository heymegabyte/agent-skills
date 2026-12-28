import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { CONTROL_PLANE_SCHEMA_VERSION, digest, flattenEnvelope, serializeTelemetry, type ExecutionEnvelope } from '../bin/control-plane-contracts.ts';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const envelope: ExecutionEnvelope = {
  schemaVersion: CONTROL_PLANE_SCHEMA_VERSION,
  identity: { companyId: 'company', projectId: 'project', issueId: 'issue', runId: 'run', correlationId: 'correlation', agentId: 'agent', provider: 'subscription-cli', model: 'codex', environment: 'test' },
  authority: { decision: 'allow', reasonCode: 'allow_policy', policyIds: ['policy'] },
  budget: { reservationId: 'reservation', idempotencyKey: 'idem', amountCentsExact: '1.0000000', status: 'reserved', companyId: 'company', projectId: 'project', agentId: 'agent' },
  trace: { traceId: 'a'.repeat(32), spanId: 'b'.repeat(16), sampled: true, classification: 'internal' },
  recovery: { route: 'primary', attempt: 0, maxAttempts: 3, deadline: '2026-11-23T12:00:00.000Z' },
  startedAt: '2026-11-23T11:00:00.000Z',
};

test('execution envelope validates and rejects unknown authority', () => {
  const schema = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'schemas', 'control-plane-execution.schema.json'), 'utf8'));
  assert.deepEqual(validateSchemaInstance(schema, envelope), []);
  assert.ok(validateSchemaInstance(schema, { ...envelope, rootPassword: true }).some((error) => error.includes('additional property')));
  assert.ok(validateSchemaInstance(schema, { ...envelope, authority: { ...envelope.authority, decision: 'bypass' } }).some((error) => error.includes('enum')));
});

test('telemetry serializer is allowlist based and removes sensitive content', () => {
  const serialized = serializeTelemetry({ runId: 'run', provider: 'codex', authorization: 'Bearer should-not-survive', prompt: 'private', arguments: { token: 'private' }, responseBody: 'private', outcome: 'succeeded', unexpected: 'drop' });
  assert.deepEqual(serialized, { runId: 'run', provider: 'codex', outcome: 'succeeded' });
  const flattened = flattenEnvelope(envelope);
  assert.equal(flattened.runId, 'run');
  assert.equal(flattened.costCentsExact, '1.0000000');
  assert.ok(!('policyIds' in flattened));
});

test('digest is deterministic and content sensitive', () => {
  assert.equal(digest({ a: 1 }), digest({ a: 1 }));
  assert.notEqual(digest({ a: 1 }), digest({ a: 2 }));
  assert.match(digest(envelope), /^sha256:[a-f0-9]{64}$/);
});

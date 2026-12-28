import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { appendTraceHop, exportWithFallback, toOtelSpans, validateTrace, type ControlPlaneTrace } from '../bin/control-plane-observability.ts';
import type { ExecutionEnvelope } from '../bin/control-plane-contracts.ts';

const envelope: ExecutionEnvelope = { schemaVersion: '1.0.0', executionId: 'exec-1', correlationId: 'corr-1', idempotencyKey: 'idem-1', intentRef: 'paperclip:issue:1', authority: { decision: 'allow', policyVersion: '1', reasonCode: 'scoped' }, trace: { traceId: 'a'.repeat(32), spanId: 'b'.repeat(16) }, createdAt: '2026-11-22T10:00:00Z' };

test('execution envelope traverses the complete component graph', () => {
  let trace: ControlPlaneTrace = { envelope, hops: [] };
  for (const component of ['paperclip-sync', 'openclaw', 'provider-launcher', 'source-evidence', 'deployment'] as const) trace = appendTraceHop(trace, { component, status: 'ok', at: '2026-11-22T10:00:00Z' });
  assert.equal(validateTrace(trace).length, 0);
  assert.deepEqual(toOtelSpans(trace).map((s) => s.name), ['control-plane.paperclip-sync', 'control-plane.openclaw', 'control-plane.provider-launcher', 'control-plane.source-evidence', 'control-plane.deployment']);
});

test('collector failure spools sanitized bounded receipt', async () => {
  const path = join(mkdtempSync(join(tmpdir(), 'cp-observe-')), 'fallback.ndjson');
  const span = toOtelSpans({ envelope, hops: [{ component: 'openclaw', status: 'ok', at: '2026-11-22T10:00:00Z' }] });
  assert.equal(await exportWithFallback(span, async () => { throw new Error('offline'); }, path, 10), 'spooled');
  assert.match(readFileSync(path, 'utf8'), /control-plane.openclaw/);
});

test('trace conformance rejects malformed identity and sensitive keys', () => {
  const malformed = { envelope: { ...envelope, trace: { traceId: 'bad', spanId: 'bad' }, password: 'forbidden' }, hops: [] } as unknown as ControlPlaneTrace;
  assert.deepEqual(validateTrace(malformed), ['invalid traceId', 'invalid spanId', 'sensitive field present']);
});

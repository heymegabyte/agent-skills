import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as t from '../bin/lib/sovereign-8-pillar-agent-telemetry.ts';

const traceId = 'a'.repeat(32);
const spanId = 'b'.repeat(16);
const traceparent = t.formatTraceparent(traceId, spanId);
test('offline aliases never attest to live state', () => {
  const report = t.runPromptfooSyntheticFleetEval();
  assert.equal(report.scope, 'offline-fixtures');
  assert.equal(report.liveFleetVerified, false);
  assert.equal(report.promptfooExecuted, false);
  assert.equal(report.passed, true);
  assert.doesNotMatch(JSON.stringify(report), /59\/59|55\/55|29\/29|6\/6/);
});
test('missing data differs from zero and duplicate evidence fails', () => {
  const fleet = t.evaluateFleet55RepositoryMultiAxisConvergence;
  assert.equal(fleet().totalRemoteRepositories, null);
  assert.equal(fleet([]).totalRemoteRepositories, 0);
  assert.equal(fleet([{ id: 'a' }]).reposWithAgentsMd, null);
  assert.equal(
    fleet([
      { id: 'a', agentsMd: true },
      { id: 'b', agentsMd: false },
    ]).reposWithAgentsMd,
    1,
  );
  assert.throws(() => fleet([{ id: 'a' }, { id: ' a ' }]));
  assert.throws(() => fleet([{ id: ' ' }]));
  assert.equal(t.evaluatePaperclipGovernanceAndWorkspaceParity().agentsWithoutPermissions, null);
});
test('metadata cannot grant consent or replace trace identity', () => {
  const event = t.buildGtmDataLayerEvent({
    eventName: 'ok',
    traceId,
    traceparent,
    attributes: { event: 'bad', trace_id: 'other', consent_mode_v2: 'granted' },
  });
  assert.equal(event.event, 'ok');
  assert.equal(event.trace_id, traceId);
  assert.deepEqual(event.consent_mode_v2, t.buildGtmConsentModeV2State({ analytics: false }));
  assert.equal(t.buildGtmConsentModeV2State({ analytics: true }).analytics_storage, 'granted');
});
test('trace and baggage bounds', () => {
  assert.doesNotMatch(t.formatTraceparent('0'.repeat(32), '0'.repeat(16)), /-0{16}/);
  const baggage = t.formatW3cBaggage({
    password: 'hidden',
    other: 'x'.repeat(8193),
    'a b': 1,
    a_b: 2,
    broken: '\ud800',
    ...Object.fromEntries(Array.from({ length: 80 }, (_, i) => ['k' + i, 'ok'])),
  });
  assert.equal(baggage.split(',').length, 64);
  assert.ok(baggage.length <= 8192);
  assert.doesNotMatch(baggage, /hidden|a_b=2/);
});
test('OTLP valid identities, unique keys, valid numeric fields and masked names', () => {
  const input = {
    traceId: '0'.repeat(32),
    spanId,
    name: 'user@example.com',
    providerName: 'local',
    requestModel: 'm',
    inputTokens: 1,
    outputTokens: 2,
    startTimeMs: 0,
    endTimeMs: 1,
    attributes: { 'gen_ai.usage.input_tokens': 3 },
  };
  const json = JSON.stringify(t.buildLangfuseV4OtlpPayload(input));
  assert.doesNotMatch(json, /user@example.com|0{32}/);
  assert.equal(json.split('gen_ai.usage.input_tokens').length, 2);
  for (const bad of [
    { inputTokens: NaN },
    { outputTokens: -1 },
    { endTimeMs: 2e13 },
    { startTimeMs: 2 },
  ])
    assert.throws(() => t.buildLangfuseV4OtlpPayload({ ...input, ...bad }));
});
test('endpoint audit preserves mount and rejects invalid destinations', () => {
  const audit = t.auditLangfuseV4Endpoint;
  assert.equal(
    audit('https://example.org/base/api/public/traces').normalizedV4EndpointUrl,
    'https://example.org/base' + t.LANGFUSE_V4_OTLP_TRACES_PATH,
  );
  for (const bad of [
    'oops',
    'http://example.org',
    'https://user@example.org',
    'https://example.org/?k=1',
  ])
    assert.throws(() => audit(bad));
});
test('score identity includes observation and full trace', () => {
  const score = t.buildLangfuseScoreEvent;
  const input = { traceId, name: 'quality', value: 1 };
  assert.notEqual(score(input).id, score({ ...input, observationId: spanId }).id);
  assert.notEqual(score(input).id, score({ ...input, traceId: traceId.slice(1) + 'f' }).id);
  assert.throws(() => score({ ...input, value: NaN }));
  assert.throws(() => score({ ...input, value: 2, dataType: 'BOOLEAN' }));
});
test('PostHog CLI exit implies neither user feedback nor measured output', () => {
  const input = {
    traceId,
    spanId,
    traceparent,
    apiKey: 'test',
    distinctId: 'local',
    model: 'model',
    provider: 'provider',
    latencySeconds: 1,
    inputCharacters: 64,
    exitCode: 0,
    escalationTier: 'local',
    taskTier: 'local',
  };
  const batch = t.buildPostHogAiGenerationPayload(input).batch as {
    properties: Record<string, unknown>;
  }[];
  assert.equal(batch.length, 3);
  const p = batch[2].properties;
  assert.notEqual(p.$ai_span_id, p.$ai_parent_id);
  assert.equal(p.$ai_parent_id, batch[1].properties.$ai_span_id);
  assert.equal(p.$ai_output_tokens, undefined);
  assert.equal(p.$ai_http_status, undefined);
  assert.equal(p.$ai_input_tokens, undefined);
});
test('Sentry rejects incomplete DSNs and masks tags', () => {
  const event = t.buildSentryEnvelopeV7({
    dsn: 'https://example.org',
    traceId,
    spanId,
    message: 'test',
    tags: { runtime: 'user@example.com' },
  });
  assert.equal(event.endpointUrl, null);
  assert.doesNotMatch(event.envelopeBody, /example.org|example.com|public_key/);
});

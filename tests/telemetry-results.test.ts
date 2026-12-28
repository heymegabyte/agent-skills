import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import * as telemetry from '../bin/lib/sovereign-8-pillar-agent-telemetry.ts';

test('retry decisions require whole counts and keep ambiguous deliveries separate', () => {
  const retry = telemetry.computeTelemetryRetryBackoff;
  for (const attempts of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => retry({ attempts }), RangeError);
  }
  for (const attempts of [0, 1, 2, 3]) {
    assert.deepEqual(retry({ attempts }), { status: 'retry', delayMs: 1000 * 2 ** attempts });
  }
  assert.deepEqual(retry({ attempts: 4 }), { status: 'dead_letter', delayMs: null });
  assert.deepEqual(retry({ attempts: 4, timedOut: true }), { status: 'reconcile_required', delayMs: null });
  assert.equal(retry({ attempts: 1, timedOut: true, deduplicatesAmbiguousDelivery: true }).delayMs, 2000);
});

test('cron reports include only measured durations of finished runs', () => {
  const cron = (status: 'in_progress' | 'ok' | 'error', durationSeconds?: number) =>
    telemetry.buildSentryReleaseSessionAndCronEnvelope({
      status, durationSeconds, release: 'local', monitorSlug: 'fixture',
    }).checkInItem;
  assert.equal('duration' in cron('ok'), false);
  assert.equal('duration' in cron('in_progress', 1), false);
  assert.equal(cron('ok', 0).duration, 0);
  assert.equal(cron('error', 0.5).duration, 0.5);
  for (const seconds of [-1, NaN, Infinity]) assert.throws(() => cron('ok', seconds), RangeError);
});

test('AI metrics reject invalid readings and preserve explicit zero', () => {
  const traceId = telemetry.newTraceId();
  const input = {
    apiKey: 'fixture', distinctId: 'local', traceId, traceparent: telemetry.formatTraceparent(traceId),
    model: 'fixture', provider: 'local', latencySeconds: 0, inputCharacters: 0, exitCode: 0,
    escalationTier: 'local', taskTier: 'local', inputTokens: 0, outputTokens: 0,
  };
  const build = telemetry.buildPostHogAiGenerationPayload;
  for (const bad of [{ latencySeconds: -1 }, { latencySeconds: NaN }, { latencySeconds: Infinity },
    { inputCharacters: 1.5 }, { exitCode: NaN }, { exitCode: 0.5 }]) {
    assert.throws(() => build({ ...input, ...bad }), RangeError);
  }
  const events = build(input).batch as { properties: Record<string, unknown> }[];
  assert.equal(events.length, 3);
  for (const event of events) assert.equal(event.properties.$ai_latency, 0);
  assert.equal(events[2].properties.$ai_input_tokens, 0);
  assert.equal(events[2].properties.$ai_output_tokens, 0);
});

test('offline reports detect incorrect observations independently', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'telemetry-results-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const lib = new URL('../bin/lib/', import.meta.url);
  copyFileSync(new URL('telemetry-privacy.ts', lib), join(directory, 'telemetry-privacy.ts'));
  const source = readFileSync(new URL('sovereign-8-pillar-agent-telemetry.ts', lib), 'utf8');
  const mutations = [
    ['INP: [200, 500]', 'INP: [1, 2]', 'core-web-vitals-and-durable-outbox-backoff'],
    ['activeAccounts[key] = entry;', 'continue;', 'circuit-breaker-expiry-pruning'],
    ['ad_user_data: marketing ?', 'ad_user_data: true ?', 'gtm-consent-mode-v2-default-deny'],
    ['$ai_parent_id: spanId,', '$ai_parent_id: input.traceId,', 'posthog-ai-tree-without-feedback'],
    ['key: "gen_ai.usage.output_tokens"', 'key: "other"', 'langfuse-v4-otlp-genai-schema'],
  ];
  for (const [needle, replacement, id] of mutations) {
    assert.equal(source.split(needle).length, 2, id);
    const file = join(directory, id + '.ts');
    writeFileSync(file, source.replace(needle, replacement));
    const variant: typeof telemetry = await import(pathToFileURL(file).href);
    const report = variant.runTelemetryContractChecks();
    assert.equal(report.passed, false, id);
    assert.deepEqual(report.checks.filter(check => !check.passed).map(check => check.id), [id]);
    assert.equal(report.passedChecks, report.totalChecks - 1);
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCloudflareFreeTierSecurityManifest,
  buildGa4ServerPurchaseEvent,
  buildPublicObservabilityEnv,
  extractGa4ClientIdFromCookie,
  runTelemetryContractChecks,
} from '../bin/lib/sovereign-8-pillar-agent-telemetry.ts';

test('legacy GA cookies yield a single complete identity or null', () => {
  assert.equal(extractGa4ClientIdFromCookie('a=b; _ga=GA1.2.123.456; c=d'), '123.456');
  for (const cookie of ['', 'other_ga=GA1.2.123.456', '_ga=GA1.2.123.456tail',
    '_ga=GA1.2.123.456; _ga=GA1.2.987.654', '_ga=bad; _ga=GA1.2.123.456']) {
    assert.equal(extractGa4ClientIdFromCookie(cookie), null);
  }
});

const purchase = { clientId: '123.456', transactionId: 'order-1', traceId: 'a'.repeat(32), value: 0 };

test('purchases preserve zero without invented engagement, tag consent or private item fields', () => {
  const item = { item_id: 'one', item_name: 'user@example.org', price: 0, email: 'private' };
  const result = buildGa4ServerPurchaseEvent({ ...purchase, items: [item] });
  assert.deepEqual(result, {
    client_id: '123.456',
    consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' },
    events: [{ name: 'purchase', params: {
      transaction_id: 'order-1', value: 0, currency: 'USD', trace_id: purchase.traceId,
      items: [{ item_id: 'one', item_name: '[REDACTED_EMAIL]', price: 0 }],
    } }],
  });
});

test('purchase validation rejects invalid measurements and unusable identifiers', () => {
  const item = { item_id: 'one', item_name: 'One', price: 1 };
  for (const invalid of [
    { clientId: ' ' }, { clientId: 'user@example.org' }, { transactionId: '' },
    { transactionId: 'user@example.org' }, { traceId: '0'.repeat(32) }, { currency: 'dollars' },
    { value: NaN }, { value: Infinity }, { value: -1 }, { items: [{ ...item, price: NaN }] },
    { items: Array(201).fill(item) },
  ]) assert.throws(() => buildGa4ServerPurchaseEvent({ ...purchase, ...invalid }));
});

test('public environment accepts only supported fields and public project credentials', () => {
  const valid = {
    POSTHOG_PROJECT_API_KEY: 'phc_example123', POSTHOG_HOST: 'https://us.i.posthog.com',
    SENTRY_DSN: 'https://public@sentry.example.org/42', SENTRY_RELEASE: 'app@1.2.3', OTLP_ENABLED: false,
  };
  assert.deepEqual(buildPublicObservabilityEnv(valid), valid);
  assert.deepEqual(buildPublicObservabilityEnv({
    VITE_POSTHOG_PROJECT_API_KEY: 'phx_fixture123', POSTHOG_HOST: 'https://host.example/?token=private',
    SENTRY_DSN: 'https://public:private@host.example/42', SENTRY_RELEASE: 'Bearer private-value',
    OTLP_ENABLED: 'private',
  }), {});
  assert.deepEqual(buildPublicObservabilityEnv({
    VITE_SENTRY_RELEASE: 'release-phx_private', SENTRY_DSN: 'https://sk_live_secret@host.example/42',
  }), {});
  for (const host of ['http://public.example', 'https://private@host.example', 'https://host.example/#private']) {
    assert.deepEqual(buildPublicObservabilityEnv({ POSTHOG_HOST: host }), {});
  }
});

test('offline security plans and local checks make no live assertions', () => {
  const manifest = buildCloudflareFreeTierSecurityManifest();
  assert.equal(manifest.scope, 'configuration-plan');
  assert.equal(manifest.liveVerified, false);
  const report = runTelemetryContractChecks();
  assert.equal(report.liveFleetVerified, false);
  assert.equal(report.promptfooExecuted, false);
  assert.equal(report.passed, true);
  assert.ok(report.checks.some(check => check.id === 'ga4-purchase-evidence' && check.passed));
});

import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';

const url = new URL('../13-observability-and-growth/square-payments.md', import.meta.url);
const guide = readFileSync(url, 'utf8');

async function example(name) {
  const block = [...guide.matchAll(/^```js\n([\s\S]*?)^```/gm)].find(([, text]) =>
    text.includes('function ' + name + '('),
  );
  assert.ok(block, 'Missing example for ' + name);
  return import('data:text/javascript,' + encodeURIComponent(block[1]));
}

test('Square is scoped by explicit request across metadata and routing', () => {
  assert.match(guide.split('---')[1], /explicitly requested/);
  assert.match(guide, /Stripe with Link enabled by default/);
  assert.match(guide, /emdash\.square_requested: true/);
  assert.doesNotMatch(
    guide,
    /Square default|else → Square|nonprofit fee =|Resend|subscription\.canceled|contribution is tax-deductible/i,
  );
  for (const [, path] of guide.matchAll(/\]\(((?:\.\.\/)?[\w./-]+\.md)\)/g)) {
    assert.ok(statSync(new URL(path, url)).isFile(), path);
  }
});

test('card verification, subscription cancellation and receipts require real evidence', () => {
  assert.match(guide, /card\.tokenize\(verificationDetails\)/);
  assert.match(guide, /subscription\.updated/);
  assert.match(guide, /canceled_date/);
  assert.match(guide, /Amazon SES/);
  assert.match(guide, /goods or services/);
  assert.doesNotMatch(guide, /unsafe-inline|card\.tokenize\(\)|crypto\.randomUUID\(\)|any CVV/);
});

test('the stored payment attempt determines amount, location and retry identity', async () => {
  const { buildPayment, matchesPayment } = await example('buildPayment');
  const attempt = Object.freeze({
    id: 'order-1',
    key: 'attempt-1',
    cents: 2500,
    locationId: 'L1',
    currency: 'USD',
  });
  const request = buildPayment(attempt, 'token');
  assert.deepEqual(request, {
    idempotency_key: 'attempt-1',
    reference_id: 'order-1',
    source_id: 'token',
    amount_money: { amount: 2500, currency: 'USD' },
    location_id: 'L1',
    autocomplete: true,
  });
  assert.deepEqual(buildPayment(attempt, 'token'), request);
  for (const cents of [0, -1, 1.25, '20', Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => buildPayment({ ...attempt, cents }, 'token'));
  }
  assert.throws(() => buildPayment({ ...attempt, currency: 'JPY' }, 'token'));
  assert.throws(() => buildPayment(attempt, ''));
  const payment = {
    id: 'p1',
    status: 'COMPLETED',
    reference_id: 'order-1',
    location_id: 'L1',
    amount_money: request.amount_money,
  };
  assert.equal(matchesPayment(attempt, payment), true);
  for (const change of [
    { status: 'APPROVED' },
    { status: 'PENDING' },
    { status: 'FAILED' },
    { status: 'CANCELED' },
    { id: '' },
    { reference_id: 'other' },
    { location_id: 'other' },
    { amount_money: { amount: 2501, currency: 'USD' } },
    { amount_money: { amount: 2500, currency: 'CAD' } },
  ]) {
    assert.equal(matchesPayment(attempt, { ...payment, ...change }), false);
  }
});

test('the SDK receives untouched text and the registered URL before durable intake', async () => {
  const { acceptEvent } = await example('acceptEvent');
  const config = {
    notificationUrl: 'https://site.invalid/hooks/square',
    signatureKey: 'fixture',
    merchantId: 'shop',
  };
  const body = '{ "event_id":"e1", "merchant_id":"shop", "type":"payment.updated" }\n';
  const request = (payload = body, signature = 'fixture-signature') =>
    new Request('https://internal.invalid/proxy', {
      method: 'POST',
      headers: { 'x-square-hmacsha256-signature': signature },
      body: payload,
    });
  let checked;
  const sdk = {
    verifySignature: async (input) => {
      checked = input;
      return true;
    },
  };
  const events = new Map();
  const store = async (event) => {
    if (!events.has(event.event_id)) events.set(event.event_id, event);
  };
  const accept = async (req, helper = sdk, persist = store) =>
    (await acceptEvent(req, config, helper, persist)).status;
  assert.equal(await accept(request(body, '')), 403);
  assert.equal(checked, undefined);
  assert.equal(await accept(request('{'), { verifySignature: async () => false }), 403);
  assert.equal(await accept(request('{')), 400);
  assert.equal(await accept(request('{}')), 400);
  assert.equal(await accept(request(body.replace('shop', 'other'))), 403);
  assert.equal(events.size, 0);
  assert.equal(
    await accept(request(), sdk, async () => {
      throw new Error('storage unavailable');
    }),
    503,
  );
  assert.equal(await accept(request()), 204);
  assert.deepEqual(checked, {
    requestBody: body,
    signatureHeader: 'fixture-signature',
    notificationUrl: config.notificationUrl,
    signatureKey: 'fixture',
  });
  assert.equal(await accept(request()), 204);
  assert.deepEqual([...events.values()], [JSON.parse(body)]);
});

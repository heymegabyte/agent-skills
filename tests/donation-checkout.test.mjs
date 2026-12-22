import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';

const guide = readFileSync(new URL('../06-build-and-slice-loop/stripe-first-donations.md', import.meta.url), 'utf8');
const examples = [...guide.matchAll(/^```ts\n([\s\S]*?)^```$/gm)]
  .filter(match => match[1].includes('function checkoutParams('));
assert.equal(examples.length, 1);
const code = stripTypeScriptTypes(examples[0][1]) + '\nexport { checkoutParams };';
const { checkoutParams } = await import('data:text/javascript,' + encodeURIComponent(code));

const policy = {
  currency: 'usd', minMinor: 100, maxMinor: 100000, extraMinor: 200,
  monthlyEnabled: true, productId: 'prod_fixture',
  successUrl: 'https://example.org/success', cancelUrl: 'https://example.org/cancel',
};
const gift = {
  reference: 'fixture', currency: 'usd', amountMinor: 5000,
  recurrence: 'monthly', monthlyConsent: true, addExtra: false,
};

for (const field of ['monthlyConsent', 'addExtra']) {
  test('donation checkout rejects malformed ' + field, () => {
    for (const value of ['false', 'true', 1, 0, null, undefined, [], {}]) {
      assert.throws(() => checkoutParams({ ...gift, [field]: value }, policy), TypeError);
    }
  });
}

test('monthly checkout requires enabled service and affirmative consent', () => {
  for (const monthlyEnabled of ['false', 'true', 1, false, undefined]) {
    assert.throws(() => checkoutParams(gift, { ...policy, monthlyEnabled }), /Monthly unavailable/);
  }
  assert.throws(() => checkoutParams({ ...gift, monthlyConsent: false }, policy), /consent missing/);
});

test('only an approved extra changes the total in either mode', () => {
  for (const monthly of [false, true]) {
    for (const addExtra of [false, true]) {
      const recurrence = monthly ? 'monthly' : 'one-time';
      const params = checkoutParams({ ...gift, recurrence, monthlyConsent: monthly, addExtra }, policy);
      assert.equal(params.mode, monthly ? 'subscription' : 'payment');
      assert.equal(params.line_items.length, 1);
      const [item] = params.line_items;
      assert.equal(item.quantity, 1);
      assert.equal(item.price_data.unit_amount, addExtra ? 5200 : 5000);
      assert.deepEqual(item.price_data.recurring, monthly ? { interval: 'month' } : undefined);
    }
  }
});

test('check the approved amount before and after adding the extra', () => {
  for (const amountMinor of [99, 100.5, NaN, Infinity, 99801]) {
    assert.throws(() => checkoutParams({ ...gift, amountMinor, addExtra: true }, policy), RangeError);
  }
  const accepted = checkoutParams({ ...gift, amountMinor: 99800, addExtra: true }, policy);
  assert.equal(accepted.line_items[0].price_data.unit_amount, policy.maxMinor);
});

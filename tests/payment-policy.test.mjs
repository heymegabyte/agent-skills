import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const rule = read('rules/payments.md');

test('the published payment pack preserves local routing and method-specific pricing', () => {
  assert.ok(JSON.parse(read('package.json')).files.includes('rules/**'));
  assert.match(read('_packs/payments.yml'), /^  - rules\/payments$/m);
  const section = (text) =>
    text.split('## New Stripe accounts for independent LLCs')[1].split('\n## ')[0].trim();
  assert.equal(section(rule), section(read('skills/stripe/SKILL.md')));
  assert.match(rule, /Stripe is the DEFAULT/);
  assert.match(rule, /emdash\.square_requested: true/);
  assert.match(rule, /Instant Bank Payments.*2\.6%.*30¢/);
  assert.doesNotMatch(
    rule,
    /Instant Bank Payments.*0\.8%|T\+2 settle|validate-payments-routing\.mjs/,
  );
  assert.match(rule, /Square Free.*3\.3%.*30¢/);
  assert.match(rule, /Online Payment APIs.*2\.9%.*30¢/);
});

test('verified event names and permission boundaries replace unconditional execution', () => {
  for (const value of [
    'x-square-hmacsha256-signature',
    'dispute.created',
    'refund.updated',
    'refund.failed',
    'charge.dispute.created',
    'stripe.disputes.close',
    'cancel_at_period_end',
    'merchant authorization',
    '2500',
    'risk_score > 75',
    '30 days',
  ])
    assert.ok(rule.includes(value), value);
  assert.doesNotMatch(
    rule,
    /Square-Signature|DISPUTE_CREATED|payment\.refund\.updated|stripe\.disputes\.accept|sub\.current_period_start/,
  );
});

test('the D1 example isolates event delivery and business operations by account and mode', (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(rule.match(/```sql\n([\s\S]*?)```/)[1]);
  const event = db.prepare(
    'INSERT INTO payment_events (source, account_id, mode, event_id, event_type) VALUES (?, ?, ?, ?, ?)',
  );
  const record = (account, mode, id) => event.run('stripe', account, mode, id, 'refund.updated');
  record('acct_1', 'test', 'evt_1');
  assert.throws(() => record('acct_1', 'test', 'evt_1'), /UNIQUE/);
  record('acct_1', 'live', 'evt_1');
  record('acct_2', 'test', 'evt_1');
  record('acct_1', 'test', 'evt_2');
  assert.throws(() => record('acct_1', 'unknown', 'evt_3'), /CHECK/);

  const claim = db.prepare(
    'INSERT INTO payment_operations (source, account_id, mode, operation_key, request_fingerprint) VALUES (?, ?, ?, ?, ?)',
  );
  const args = ['stripe', 'acct_1', 'test', 'refund:invoice-42:request-1'];
  claim.run(...args, 'fixture');
  assert.equal(
    db.prepare('SELECT request_fingerprint FROM payment_operations').get().request_fingerprint,
    'fixture',
  );
  assert.throws(() => claim.run(...args, 'fixture'), /UNIQUE/);
  claim.run('stripe', 'acct_2', 'test', args[3], 'fixture');
  claim.run('stripe', 'acct_1', 'live', args[3], 'fixture');
  claim.run('square', 'acct_1', 'test', args[3], 'fixture');
});

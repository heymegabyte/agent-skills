import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const guide = read('reference/refund-automation.md');
const sql = (text) => [...text.matchAll(/```sql\n([\s\S]*?)```/g)].map((match) => match[1]);
const scope = ['stripe', 'acct', 'test'];
const key = 'refund:charge:request';

function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(sql(read('rules/payments.md'))[0]);
  const blocks = sql(guide);
  assert.equal(blocks.length, 2);
  const add = db.prepare(`INSERT INTO payment_operations
    (source, account_id, mode, operation_key, request_fingerprint, state, provider_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)`);
  return {
    db,
    seed: (state, id = null, op = key, account = scope, fingerprint = 'v1') =>
      add.run(...account, op, fingerprint, state, id),
    claim: db.prepare(blocks[0]),
    receipt: db.prepare(blocks[1]),
  };
}

test('one pending claim per scoped request with matching fingerprint', (t) => {
  const { seed, claim } = fixture(t);
  seed('pending');
  for (const args of [
    ['square', 'acct', 'test', key, 'v1'],
    ['stripe', 'other', 'test', key, 'v1'],
    ['stripe', 'acct', 'live', key, 'v1'],
    [...scope, key + '2', 'v1'],
    [...scope, key, 'changed'],
  ])
    assert.equal(claim.run(...args).changes, 0);
  assert.equal(claim.run(...scope, key, 'v1').changes, 1);
  assert.equal(claim.run(...scope, key, 'v1').changes, 0);
});

test('unresolved and terminal operations never replay or announce success prematurely', (t) => {
  const { seed, claim, receipt } = fixture(t);
  for (const state of ['pending', 'claimed', 'uncertain', 'failed', 'succeeded']) {
    const op = key + state;
    seed(state, 're_1', op);
    assert.equal(claim.run(...scope, op, 'v1').changes, 0);
    if (state !== 'succeeded') assert.equal(receipt.run(...scope, op, 'v1').changes, 0);
  }
});

test('receipt requires a confirmed refund, matching input and usable provider ID', (t) => {
  const { seed, receipt } = fixture(t);
  for (const [i, id] of [null, '', '   '].entries()) {
    seed('succeeded', id, key + i);
    assert.equal(receipt.run(...scope, key + i, 'v1').changes, 0);
  }
  for (const op of ['dispute:123', 'receipt:123', 'REFUND:wrong', 'refund:']) {
    seed('succeeded', 'id', op);
    assert.equal(receipt.run(...scope, op, 'v1').changes, 0);
  }
  seed('succeeded', 're_1');
  assert.equal(receipt.run(...scope, key, 'changed').changes, 0);
  assert.equal(receipt.run('stripe', 'other', 'test', key, 'v1').changes, 0);
});

test('receipt identity follows provider refund across event replays and partial refunds', (t) => {
  const { db, seed, receipt } = fixture(t);
  for (const account of [
    scope,
    ['stripe', 'acct', 'live'],
    ['stripe', 'other', 'test'],
    ['square', 'acct', 'test'],
  ]) {
    for (const [suffix, id, expected] of [
      ['', 'r1', 1],
      ['alias', 'r1', 0],
      ['partial', 'r2', 1],
    ]) {
      seed('succeeded', id, key + suffix, account);
      assert.equal(receipt.run(...account, key + suffix, 'v1').changes, expected);
      assert.equal(receipt.run(...account, key + suffix, 'v1').changes, 0);
    }
  }
  assert.equal(
    db
      .prepare(
        "SELECT count(*) AS n FROM payment_operations WHERE state = 'pending' AND operation_key GLOB 'receipt:*'",
      )
      .get().n,
    8,
  );
});

test('guide excludes unsafe historical handlers', () => {
  assert.doesNotMatch(
    guide,
    /disputes\.accept\(|Math\.abs\(invoice\.amount_due\)|submit: true|RESEND_API_KEY|sub\.current_period_start/,
  );
});

test('aborted confirmation transaction leaves no queued receipt or false success', (t) => {
  const { db, seed, receipt } = fixture(t);
  seed('claimed');
  db.exec(
    "CREATE TRIGGER fail_enqueue BEFORE INSERT ON payment_operations WHEN NEW.operation_key GLOB 'receipt:*' BEGIN SELECT RAISE(ABORT, 'outbox unavailable'); END",
  );
  db.exec('BEGIN');
  try {
    db.exec(
      "UPDATE payment_operations SET state = 'succeeded', provider_id = 'r1' WHERE state = 'claimed'",
    );
    assert.throws(() => receipt.run(...scope, key, 'v1'), /outbox unavailable/);
  } finally {
    db.exec('ROLLBACK');
  }
  assert.deepEqual(
    db
      .prepare('SELECT state, provider_id FROM payment_operations')
      .all()
      .map((row) => ({ ...row })),
    [{ state: 'claimed', provider_id: null }],
  );
});

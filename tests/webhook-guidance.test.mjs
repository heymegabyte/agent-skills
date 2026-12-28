import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

function statements(directory, expected) {
  const path = new URL(`../${directory}/webhook-receiver-architecture.md`, import.meta.url);
  const blocks = [...readFileSync(path, 'utf8').matchAll(/^```sql\r?\n([\s\S]*?)^```\r?$/gm)];
  assert.equal(blocks.length, expected, path.pathname);
  return blocks.map(match => match[1]);
}

function inbox(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(statements('rules', 1)[0]);
  const [insert, claim, complete, release] = statements('reference', 4).map(sql => {
    const statement = db.prepare(sql);
    // Node treats D1's numbered placeholders as named bindings.
    return (...values) => statement.get(Object.fromEntries(values.map((v, i) => [`?${i + 1}`, v])));
  });
  return { insert, claim, complete, release };
}

const event = ['stripe', 'tenant-a', 'evt', 'paid', '{"order":1}', 100];

test('inbox accepts one delivery per provider and tenant without masking malformed work', t => {
  const { insert, claim } = inbox(t);
  const first = insert(...event);
  assert.equal(insert(...event), undefined);
  assert.notEqual(insert('stripe', 'tenant-b', ...event.slice(2)).id, first.id);
  assert.notEqual(insert('square', ...event.slice(1)).id, first.id);
  assert.throws(() => insert(...event.slice(0, 2), 'bad', 'paid', '{', 100), /CHECK constraint/i);
  const row = claim('first', 200, 100);
  assert.equal(row.id, first.id);
  assert.equal(row.scope, 'tenant-a');
  assert.equal(row.work, event[4]);
});

test('expired ownership cannot complete or reschedule a successor’s work', t => {
  const { insert, claim, complete, release } = inbox(t);
  const { id } = insert(...event);
  assert.equal(claim('early', 200, 99), undefined);
  assert.equal(claim('first', 200, 100).attempts, 1);
  assert.equal(claim('busy', 300, 199), undefined);
  assert.equal(complete(200, id, 'first'), undefined);
  assert.equal(claim('second', 300, 200).attempts, 2);
  assert.equal(complete(201, id, 'first'), undefined);
  assert.equal(release('pending', 210, id, 'first'), undefined);
  assert.equal(release('pending', 250, id, 'second').id, id);
  assert.equal(claim('early', 400, 249), undefined);
  assert.equal(claim('third', 400, 250).attempts, 3);
  assert.equal(complete(251, id, 'third').id, id);
  assert.equal(complete(252, id, 'third'), undefined);
  assert.equal(insert(...event), undefined);
  assert.equal(claim('again', 600, 500), undefined);
});

test('a failed delivery can be quarantined but cannot forge a successful transition', t => {
  const { insert, claim, release } = inbox(t);
  const { id } = insert(...event);
  assert.equal(claim('consumer', 200, 100).id, id);
  assert.equal(release('processed', 150, id, 'consumer'), undefined);
  assert.equal(release('dead_lettered', 150, id, 'consumer').id, id);
  assert.equal(claim('again', 400, 300), undefined);
});

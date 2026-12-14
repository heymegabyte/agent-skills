import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const guide = readFileSync(
  new URL('../15-site-generation/non-technical-owner-onboarding.md', import.meta.url),
  'utf8',
);
function setup(t) {
  const statements = [...guide.matchAll(/```sql\n([\s\S]+?)\n```/g)].map((m) => m[1]);
  assert.equal(statements.length, 4);
  const [schema, edit, approve, verify] = statements;
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(schema);
  db.exec(
    "INSERT INTO sites(site, owner) VALUES ('pizza', 'mario'), ('cafe', 'mario'), ('books', 'jill')",
  );
  return {
    edit: (...args) => db.prepare(edit).run(...args).changes,
    approve: (...args) => db.prepare(approve).run(...args).changes,
    verify: (...args) => db.prepare(verify).run(...args).changes,
    state: () => db.prepare("SELECT draft, pending, live FROM sites WHERE site='pizza'").get(),
  };
}

test('a first draft requires approval and matching production readback', (t) => {
  const { edit, approve, verify, state } = setup(t);
  assert.equal(approve('pizza', 'mario', 0), 0);
  assert.equal(edit('pizza', 0), 1);
  assert.equal(verify('pizza', 1), 0);
  assert.equal(approve('pizza', 'mario', 1), 1);
  assert.equal(approve('pizza', 'mario', 1), 0);
  assert.equal(edit('pizza', 1), 0);
  assert.equal(verify('cafe', 1), 0);
  assert.equal(verify('pizza', 2), 0);
  assert.equal(state().live, 0);
  assert.equal(verify('pizza', 1), 1);
  assert.equal(verify('pizza', 1), 0);
  assert.equal(approve('pizza', 'mario', 1), 0);
  assert.deepEqual({ ...state() }, { draft: 1, pending: null, live: 1 });
});

test('old links, a different owner and duplicate intake cannot release an edit', (t) => {
  const { edit, approve, verify, state } = setup(t);
  assert.equal(edit('pizza', 0), 1);
  assert.equal(edit('pizza', 0), 0);
  assert.equal(approve('pizza', 'mario', 1), 1);
  assert.equal(verify('pizza', 1), 1);
  assert.equal(edit('pizza', 1), 1);
  assert.equal(edit('pizza', 2), 1);
  assert.equal(approve('pizza', 'mario', 2), 0);
  assert.equal(approve('pizza', 'jill', 3), 0);
  assert.equal(approve('pizza', 'mario', 3), 1);
  assert.equal(verify('pizza', 2), 0);
  assert.deepEqual({ ...state() }, { draft: 3, pending: 3, live: 1 });
});

test('onboarding separates discovery, approval, billing and delivery', () => {
  assert.doesNotMatch(
    guide,
    /findplacefromtext|Places API patch|no manual KYC|within 60 seconds|\$12\/yr/i,
  );
  for (const term of [
    'Text Search (New)',
    'private draft',
    'Amazon SES',
    'charges_enabled',
    'payouts_enabled',
    'keyboard',
    'manual entry',
  ])
    assert.ok(guide.includes(term), term);
});

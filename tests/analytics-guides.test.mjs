import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const read = name => readFileSync(new URL('../13-observability-and-growth/' + name + '.md', import.meta.url), 'utf8');

function example(file, language, marker) {
  const block = read(file).split('\n```' + language + '\n').slice(1)
    .map(text => text.split('\n```')[0]).find(text => text.includes(marker));
  assert.ok(block, file + ' missing ' + marker);
  return block;
}

async function helper(file, name) {
  const code = example(file, 'js', 'export function ' + name);
  const module = await import('data:text/javascript,' + encodeURIComponent(code));
  return module[name];
}

test('optional intent events require current permission and omit free text', async () => {
  const intent = await helper('analytics-configuration', 'intentEvent');
  const input = { action: 'phone_click', slot: 'hero', phone: '555', event: 'purchase', query: 'sensitive' };
  assert.deepEqual(intent(true, input), { event: 'phone_click', slot: 'hero' });
  for (const permission of [false, null, undefined, 'granted', 1]) assert.equal(intent(permission, input), null);
  for (const bad of [null, {}, { ...input, action: 'purchase' }, { ...input, slot: 'private' }]) {
    assert.equal(intent(true, bad), null);
  }
});

test('cohort query orders matching identities, excludes recent entries and counts each actor once', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('CREATE TABLE events (org_id TEXT, actor_id TEXT, event_name TEXT, occurred_at INTEGER)');
  const put = db.prepare('INSERT INTO events VALUES (?, ?, ?, ?)');
  const query = db.prepare(example('activation-funnel', 'sql', 'WITH signups AS'));
  const day = 86400;
  const result = () => ({ ...query.get('a', 0, day, 30 * day) });
  assert.deepEqual(result(), { signups: 0, activated: 0, returned: 0, paid: 0, activation_pct: null });
  const add = (id, event, at, org = 'a') => put.run(org, id, event, at);
  for (const id of ['x', 'y', 'z', 'prior']) add(id, 'signup:complete', 0);
  add('prior', 'signup:complete', -day);
  add('x', 'signup:complete', 1);
  add('x', 'project_first_published', day);
  add('x', 'project_first_published', day);
  add('x', 'session_started', day);
  add('x', 'session_started', 2 * day);
  add('x', 'payment_confirmed', 30 * day);
  add('y', 'project_first_published', -1);
  add('y', 'project_first_published', 5, 'b');
  add('y', 'project_first_published', day + 1);
  add('z', 'project_first_published', 1);
  add('z', 'session_started', day - 1);
  add('z', 'payment_confirmed', day);
  add('z', 'session_started', 2 * day);
  add('z', 'payment_confirmed', 30 * day + 1);
  add('new', 'signup:complete', 1);
  assert.deepEqual(result(), { signups: 3, activated: 2, returned: 2, paid: 1, activation_pct: 66.67 });
  assert.equal(query.get('a', 0, day, 31 * day).signups, 4);
});

test('an onboarding retry does not emit a second completion for the same tenant', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(example('activation-funnel', 'sql', 'CREATE TABLE onboarding_completions'));
  const insert = db.prepare(example('activation-funnel', 'sql', 'INSERT INTO onboarding_completions'));
  const write = org => insert.run(org, 'x', 'publish', 123).changes;
  assert.deepEqual([write('a'), write('a'), write('b')], [1, 0, 1]);
});

test('conversion rates distinguish no observations from observed zero', async () => {
  const rate = await helper('conversion-optimization', 'conversionRate');
  assert.equal(rate(0, 0), null);
  assert.equal(rate(0, 8), 0);
  assert.equal(rate(2, 8), 0.25);
  for (const pair of [[2, 1], [-1, 1], [1.1, 2], [1, NaN], ['1', 1]]) assert.throws(() => rate(...pair), RangeError);
});

test('release gating rejects truthy strings, overrides during a stop and missing state', async () => {
  const visible = await helper('feature-flags-and-experiments', 'mayRender');
  assert.equal(visible(true, false), true);
  for (const decision of [false, 'control', 'false', 1, null, undefined]) assert.equal(visible(decision, false), false);
  for (const kill of [true, null, undefined, 'false']) assert.equal(visible(true, kill), false);
  const guide = read('feature-flags-and-experiments');
  assert.match(guide, /Flagship/);
  assert.match(guide, /rollout_percent=0/);
  assert.doesNotMatch(guide, /@angular|POSTHOG_PERSONAL_API_KEY|1000 per variant/);
});

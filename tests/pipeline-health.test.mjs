import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../08-deploy-and-runtime-verification/pipeline-health-check.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

import { DatabaseSync } from 'node:sqlite';

test('read-only triage separates bad clocks, stalls, errors and terminal rows', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('CREATE TABLE sites (id TEXT, status TEXT, updated_at TEXT, deleted_at TEXT)');
  const now = '2026-12-14T12:00:00Z';
  const add = db.prepare('INSERT INTO sites VALUES (?,?,?,?)');
  for (const [id, state, time, deleted = null] of [
    ['late', 'building', '2026-12-14 11:30:00'], ['ok', 'queued', '2026-12-14T11:30:01Z'],
    ['bad', 'imaging', null], ['broken', 'uploading', 'invalid'], ['ahead', 'collecting', '2026-12-14T12:01:00Z'],
    ['old', 'generating', '2026-12-14T12:00:00+02:00'], ['failed', 'error', now],
    ['done', 'published', null], ['gone', 'queued', null, now], ['new', 'unrecognized', now],
  ]) add.run(id, state, time, deleted);
  db.exec('PRAGMA query_only=ON');
  const audit = db.prepare(guide.split('```sql\n')[1].split('\n```')[0]);
  const rows = audit.all(now);
  assert.deepEqual(Object.fromEntries(rows.map(x => [x.id, x.reason])), {
    late: 'stale', bad: 'invalid', broken: 'invalid', ahead: 'future', old: 'stale',
    failed: 'error', new: 'unknown',
  });
  assert.throws(() => api.assess(rows, {}));
  assert.equal(audit.all('invalid').find(x => x.id === 'ok').reason, 'invalid');
});

test('an empty query alone never permits a launch', () => {
  const checks = { cron: true, workflow: true, canary: true, release: true };
  assert.equal(api.assess([], checks), 'ready');
  for (const key of Object.keys(checks)) {
    assert.throws(() => api.assess([], { ...checks, [key]: 'false' }));
  }
  assert.throws(() => api.assess(null, checks));
  assert.throws(() => api.assess([{ reason: 'error' }], checks));
});

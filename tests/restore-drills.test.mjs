import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../08-deploy-and-runtime-verification/backup-and-disaster-recovery.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

function fixture() {
  const restored = new Map(['db','kv','objects','config','source'].map(k => [k, Buffer.from(k)]));
  const manifest = [...restored].map(([name, data]) => ({
    name, bytes: data.length, sha256: createHash('sha256').update(data).digest('hex'),
  }));
  return { restored, manifest };
}

test('check bytes independently and reject incomplete or ambiguous sets', () => {
  const { restored, manifest } = fixture();
  api.verifyCopy(manifest, restored);
  assert.throws(() => api.verifyCopy([], new Map()));
  assert.throws(() => api.verifyCopy([...manifest, manifest[0]], restored));
  const partial = new Map(restored);
  partial.delete('objects');
  assert.throws(() => api.verifyCopy(manifest, partial));
  assert.throws(() => api.verifyCopy(manifest.filter(x => x.name !== 'objects'), partial));
  restored.set('db', Buffer.from('xx'));
  assert.throws(() => api.verifyCopy(manifest, restored));
});

test('recovery deadlines use the incident and the common data point', () => {
  const facts = { point: 100, incident: 150, verified: 220, rpo: 50, rto: 70 };
  assert.deepEqual(api.timing(facts), { lost: 50, elapsed: 70 });
  for (const patch of [{ point: 99 }, { verified: 221 }, { point: 151 }, { verified: 149 },
    { rto: Infinity }, { rpo: '50' }, { incident: null }]) {
    assert.throws(() => api.timing({ ...facts, ...patch }));
  }
});

test('local restore rejects foreign key orphans even when row counts match', t => {
  const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
  t.after(() => db.close());
  db.exec('CREATE TABLE parent(id INTEGER PRIMARY KEY); CREATE TABLE child(id INTEGER REFERENCES parent);');
  db.exec('INSERT INTO parent VALUES (1); INSERT INTO child VALUES (1)');
  api.checkSqlite(db);
  db.exec('UPDATE child SET id=2');
  assert.throws(() => api.checkSqlite(db));
});

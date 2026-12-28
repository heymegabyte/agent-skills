import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matchesGlob } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const read = (name) =>
  readFileSync(new URL('../05-architecture-and-stack/' + name + '.md', import.meta.url), 'utf8');
const orm = read('drizzle-orm-and-migrations');
const drive = read('cf-hyperdrive');
const blocks = (doc, lang) =>
  doc
    .split('```' + lang + '\n')
    .slice(1)
    .map((part) => part.split('\n```')[0]);

test('the D1 binding discovers only the sample generated migrations and targets are explicit', () => {
  const [binding] = JSON.parse(blocks(orm, 'json')[0]).d1_databases;
  const dir = orm.match(/out: '\.\/([^']+)'/)[1];
  assert.equal(binding.migrations_dir, dir);
  const paths = [
    '001_first/migration.sql',
    '002_next/migration.sql',
    'ignored.sql',
    '001_first/snapshot.json',
  ];
  assert.deepEqual(
    paths.filter((path) => matchesGlob(dir + '/' + path, binding.migrations_pattern)),
    paths.slice(0, 2),
  );
  const commands = blocks(orm, 'bash')
    .join('\n')
    .split('\n')
    .filter((line) => line.includes('d1 migrations apply'));
  assert.equal(commands.length, 2);
  for (const [i, mode] of ['local', 'remote'].entries()) {
    assert.ok(commands[i].endsWith(' ' + binding.binding + ' --' + mode));
  }
  assert.match(orm, /defineRelations\(/);
  assert.match(orm, /where: \{ deletedAt: \{ isNull: true \}/);
  assert.doesNotMatch(orm, /relations\(users,|drizzle-orm@latest/);
});

test('local migration enforces role and author constraints and replays synthetic seeds', (t) => {
  const [schema, seed, feed] = blocks(orm, 'sql');
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(schema);
  db.exec(seed);
  db.exec(seed);
  assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 1);
  assert.equal(db.prepare('SELECT count(*) AS n FROM posts').get().n, 1);
  assert.throws(() => db.exec("UPDATE users SET role='other'"), /CHECK/);
  assert.throws(() => db.exec("UPDATE posts SET author_id='missing'"), /FOREIGN KEY/);
  assert.throws(() => db.exec('UPDATE users SET role=NULL'), /NOT NULL/);
  const visible = () =>
    db
      .prepare(feed)
      .all()
      .map((row) => row.slug);
  assert.deepEqual(visible(), ['welcome']);
  db.exec('UPDATE posts SET published_at=unixepoch()+3600');
  assert.deepEqual(visible(), []);
  db.exec('UPDATE posts SET published_at=NULL');
  assert.deepEqual(visible(), []);
  db.exec('UPDATE posts SET published_at=1; UPDATE users SET deleted_at=unixepoch()');
  assert.deepEqual(visible(), []);
});

async function example() {
  const source = blocks(drive, 'js')[0];
  assert.ok(source);
  return import('data:text/javascript,' + encodeURIComponent(source));
}

test('the cached binding requires explicit eligibility and an available endpoint', async () => {
  const { chooseBinding } = await example();
  const env = { DB_PRIMARY: {}, DB_CATALOG: {} };
  for (const choice of [undefined, false, 'true', 1])
    assert.equal(chooseBinding(env, choice), env.DB_PRIMARY);
  assert.equal(chooseBinding(env, true), env.DB_CATALOG);
  assert.equal(chooseBinding({ DB_PRIMARY: env.DB_PRIMARY }, true), env.DB_PRIMARY);
  assert.doesNotMatch(drive, /method === 'GET'|sql\.unsafe|user:password|port 6543/);
});

test('the example closes each client on connect errors, query errors and success', async () => {
  const { listProducts } = await example();
  for (const failure of ['connect', 'query', 'none']) {
    const history = [];
    class Client {
      constructor({ connectionString }) {
        history.push(connectionString);
      }
      async connect() {
        history.push('connect');
        if (failure === 'connect') throw Error('connect');
      }
      async query(sql, params) {
        history.push('query');
        assert.match(sql, /tenant_id = \$1/);
        assert.deepEqual(params, ['fixture']);
        if (failure === 'query') throw Error('query');
        return { rows: [{ id: 'p1', name: 'Sample' }] };
      }
      async end() {
        history.push('end');
      }
    }
    const result = listProducts(Client, { DB_PRIMARY: { connectionString: 'primary' } }, 'fixture');
    if (failure === 'none') assert.deepEqual(await result, [{ id: 'p1', name: 'Sample' }]);
    else await assert.rejects(result, new RegExp(failure));
    assert.deepEqual(history, [
      'primary',
      'connect',
      ...(failure === 'connect' ? [] : ['query']),
      'end',
    ]);
  }
});

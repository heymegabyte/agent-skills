import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const guide = readFileSync('15-site-generation/pseo-templates.md', 'utf8');
const block = (lang) => guide.split('```' + lang + '\n')[1]?.split('```')[0];

function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(block('sql'));
  const add = db.prepare(
    'INSERT INTO pseo_pages(type,slug,title,h1,variables) VALUES (?,?,?, ?,?)',
  );
  return {
    db,
    create: (kind, slug, vars = '{}') =>
      add.run(kind, slug, kind + ' title', kind + ' heading', vars),
  };
}

test('page data starts in draft and constrains type, slug, object and publication', (t) => {
  const { db, create } = fixture(t);
  create('local', 'a-town');
  assert.equal(db.prepare('SELECT published FROM pseo_pages').get().published, 0);
  for (const args of [
    ['local', 'a-town'],
    ['unknown', 'a'],
    ['pricing', 'a/b'],
    ['local', '-a'],
    ['template', 'a', '[1]'],
    ['local', 'b', 'null'],
    ['local', 'a', 'oops'],
  ])
    assert.throws(() => create(...args));
  for (const set of ['published=2', 'published=1', "title=' '", 'content_modified=-1'])
    assert.throws(() => db.exec('UPDATE pseo_pages SET ' + set), /constraint/i);
});

test('read the requested family and current publication decision before rendering', async (t) => {
  const { db, create } = fixture(t);
  const { loadPage } = await import('data:text/javascript,' + encodeURIComponent(block('js')));
  const binding = {
    withSession(mode) {
      assert.equal(mode, 'first-primary');
      return {
        prepare(sql) {
          return {
            bind(...args) {
              return { first: async () => db.prepare(sql).get(...args) ?? null };
            },
          };
        },
      };
    },
  };
  for (const type of ['local', 'integration', 'competitive', 'alternative', 'template', 'pricing'])
    create(type, 'shared');
  assert.equal(await loadPage(binding, true, 'local', 'shared'), null);
  db.exec("UPDATE pseo_pages SET published=1,content_hash='rev1',content_modified=1700000000");
  for (const kind of ['local', 'pricing']) {
    const row = await loadPage(binding, true, kind, 'shared');
    assert.equal(row.type, kind);
    assert.deepEqual(row.variables, {});
  }
  for (const bad of [false, undefined, 'true', 1])
    assert.equal(await loadPage(null, bad, 'local', 'shared'), null);
  for (const [type, slug] of [
    ['bad', 'shared'],
    ['pricing', 'a/b'],
    ['local', ''],
  ])
    assert.equal(await loadPage(null, true, type, slug), null);
  db.exec("UPDATE pseo_pages SET published=0 WHERE type='pricing'");
  assert.equal(await loadPage(binding, true, 'pricing', 'shared'), null);
  assert.equal((await loadPage(binding, true, 'local', 'shared')).type, 'local');
});

test('distinguish supported claims and significant changes from regeneration', () => {
  assert.doesNotMatch(
    guide,
    /Min words|in 5 Minutes|G2\/Capterra own|ping sitemap|KV\.get|Free Quote/,
  );
  for (const term of [
    'areaServed',
    'HowTo',
    'Article',
    'ItemList',
    'CreativeWork',
    'SoftwareApplication',
    'pseo_enabled',
    'rollout_percent',
    'content_modified',
  ])
    assert.ok(guide.includes(term), term);
});

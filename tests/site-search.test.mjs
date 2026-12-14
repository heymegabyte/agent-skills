import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const doc = readFileSync('06-build-and-slice-loop/site-search.md', 'utf8');
const block = (language) => doc.split('```' + language + '\n')[1]?.split('\n```')[0];
const example = () => import('data:text/javascript,' + encodeURIComponent(block('js')));
const site = { siteId: 'docs', instanceId: 'shared' };

test('setup and indexing use the same site metadata and verify the item receipt', async () => {
  const { provision, indexPage } = await example();
  const binding = JSON.parse(block('json')).ai_search_namespaces[0];
  assert.equal(binding.binding, 'AI_SEARCH');
  const config = await provision({ create: (input) => input }, site.instanceId);
  assert.equal(config.id, 'shared');
  assert.deepEqual(config.custom_metadata, [{ field_name: 'site_id', data_type: 'text' }]);
  const page = { slug: 'terms', revision: 1, body: 'Published text', published: true };
  let status = 'completed';
  const instance = {
    items: {
      uploadAndPoll(key, body, options) {
        assert.equal(key, 'docs/terms/1.txt');
        assert.equal(body, page.body);
        assert.deepEqual(options.metadata, { site_id: 'docs' });
        return { id: 'abc', status, key };
      },
    },
  };
  assert.equal((await indexPage(instance, site.siteId, page)).id, 'abc');
  status = 'skipped';
  await assert.rejects(indexPage(instance, site.siteId, page), /Index/);
  await assert.rejects(indexPage(instance, site.siteId, { ...page, published: false }), /Page/);
});

test('ranking uses current page text, excludes retired and foreign pages and collapses chunks', async (t) => {
  const { search } = await example();
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(block('sql'));
  db.exec(`INSERT INTO public_search VALUES
    ('docs','alpha',1,'Alpha','New A'), ('docs','beta',3,'Beta','New B'),
    ('docs2','other',1,'Other','Foreign');`);
  const beta = db.prepare('SELECT item_key FROM public_search WHERE slug = ?').get('beta');
  assert.equal(beta.item_key, 'docs/beta/3.txt');
  const DB = {
    prepare: (sql) => ({
      bind: (...args) => ({
        all: () => {
          return {
            results: db
              .prepare(sql)
              .all(...args)
              .map((row) => ({ ...row })),
          };
        },
      }),
    }),
  };
  const keys = [
    'docs2/other/1.txt',
    'docs/beta/2.txt',
    'docs/gone/1.txt',
    'docs/beta/3.txt',
    'docs/beta/3.txt',
    'docs/alpha/1.txt',
  ];
  const AI_SEARCH = {
    get(id) {
      assert.equal(id, 'shared');
      return {
        search({ messages, ai_search_options: options }) {
          assert.deepEqual(messages, [{ role: 'user', content: 'help' }]);
          assert.deepEqual(options.retrieval.filters, { site_id: { $eq: 'docs' } });
          assert.equal(options.retrieval.max_num_results, 10);
          return { chunks: keys.map((key) => ({ item: { key }, text: 'obsolete' })) };
        },
      };
    },
  };
  const run = () => search({ DB, AI_SEARCH }, site, ' help ', 2);
  assert.deepEqual(await run(), [
    { url: '/beta', title: 'Beta', snippet: 'New B' },
    { url: '/alpha', title: 'Alpha', snippet: 'New A' },
  ]);
  db.exec('DELETE FROM public_search');
  assert.deepEqual(await run(), []);
});

test('invalid inputs and provider failures stay distinct from a real empty list', async () => {
  const { search } = await example();
  for (const [q, limit] of [
    [' ', 1],
    ['q', 0],
    ['q', 11],
    ['x'.repeat(201), 2],
    ['q', 1.5],
  ]) {
    await assert.rejects(search({}, site, q, limit), /Query/);
  }
  const mock = (chunks) => ({ AI_SEARCH: { get: () => ({ search: () => ({ chunks }) }) } });
  await assert.rejects(search(mock(null), site, 'q', 1), /Search/);
  assert.deepEqual(await search(mock([]), site, 'q', 1), []);
});

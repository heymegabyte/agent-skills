import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const guide = readFileSync('05-architecture-and-stack/dynamic-sitemap-from-d1.md', 'utf8');
const block = (lang) => guide.split('```' + lang + '\n')[1]?.split('```')[0];
const origin = 'https://site.example';
const paths = [
  '/',
  '/about',
  '/contact',
  '/services',
  ...Array.from({ length: 7 }, (_, i) => '/p' + i),
];
const index = (...names) =>
  '<sitemapindex>' +
  names.map((p) => '<sitemap><loc>' + origin + '/' + p + '</loc></sitemap>').join('') +
  '</sitemapindex>';
const urls = (paths) =>
  '<urlset>' + paths.map((p) => '<url><loc>' + origin + p + '</loc></url>').join('') + '</urlset>';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'partitioned-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dist = join(root, 'dist');
  mkdirSync(dist);
  const put = (name, value) => writeFileSync(join(dist, name), value);
  for (const p of paths) put((p === '/' ? 'index' : p.slice(1)) + '.html', '<main>Page</main>');
  writeFileSync(join(root, '_org_type.json'), '{"org_type":"portfolio"}');
  writeFileSync(join(root, '_url_inventory.json'), '[]');
  const run = (status, docs) => {
    const prelude =
      'const docs=' +
      JSON.stringify(docs ?? {}) +
      ';globalThis.fetch=async url=>{const body=docs[String(url)];return body?new Response(body):new Response(null,{status:404})}';
    const args = docs
      ? [
          '15-site-generation/validate-page-set-completeness.mjs',
          '--dir',
          root,
          '--deployed-url',
          origin,
        ]
      : ['15-site-generation/validate-page-count.mjs', root];
    const result = spawnSync(
      process.execPath,
      ['--import', 'data:text/javascript,' + encodeURIComponent(prelude), ...args],
      { encoding: 'utf8' },
    );
    assert.equal(result.status, status, result.stdout + result.stderr);
    return result.stderr;
  };
  return { dist, put, run };
}

test('local static and classified gates resolve index files and check all HTML', (t) => {
  const { put, run, dist } = fixture(t);
  put('sitemap.xml', index('first.xml', 'second.xml'));
  put('first.xml', urls(paths.slice(0, 5)));
  put('second.xml', urls(paths.slice(5)));
  run(0);
  for (const child of [
    urls(['/absent']),
    urls(['/about/']),
    index('first.xml'),
    urls(['/p5']).replace(origin, 'https://else.example'),
    '<urlset/>',
  ]) {
    put('second.xml', child);
    run(1);
  }
  put('sitemap.xml', index('missing.xml'));
  run(1);
  symlinkSync(join(dist, 'first.xml'), join(dist, 'missing.xml'));
  run(1);
});

test('deployment checks same-origin children and rejects partial or duplicate inventory', (t) => {
  const { run } = fixture(t);
  const docs = {
    [origin + '/sitemap.xml']: index('one.xml', 'two.xml'),
    [origin + '/one.xml']: urls(paths.slice(0, 4)),
    [origin + '/two.xml']: urls(paths.slice(4)),
  };
  run(0, docs);
  assert.match(run(1, { ...docs, [origin + '/two.xml']: null }), /404/);
  assert.match(run(1, { ...docs, [origin + '/two.xml']: urls(paths) }), /duplicate/i);
  assert.match(
    run(1, { ...docs, [origin + '/sitemap.xml']: index('one.xml', 'one.xml') }),
    /duplicate/i,
  );
  assert.match(
    run(1, {
      ...docs,
      [origin + '/sitemap.xml']: index('one.xml').replace(origin, 'https://else.example'),
    }),
    /origin/i,
  );
});

test('execute the release recipe against SQLite and read the generated index', async (t) => {
  const { put, run } = fixture(t);
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(block('sql'));
  const add = db.prepare(
    'INSERT INTO sitemap_entries(revision,path,content_modified) VALUES (?,?,?)',
  );
  for (const path of paths) add.run('r1', path, 1700000000);
  add.run('r1', '/a&b', null);
  put('a&b.html', '<p>Actual</p>');
  add.run('r2', '/withdrawn', null);
  const binding = {
    prepare(sql) {
      return {
        bind(...args) {
          return { all: async () => ({ results: db.prepare(sql).all(...args) }) };
        },
      };
    },
  };
  const { publishSitemap } = await import(
    'data:text/javascript,' + encodeURIComponent(block('js'))
  );
  const docs = new Map();
  await publishSitemap(
    binding,
    origin,
    'r1',
    async (name, xml) => {
      docs.set(name, xml);
      put(name, xml);
    },
    3,
    1200,
  );
  assert.equal(docs.size, 5);
  assert.equal([...docs.keys()].at(-1), 'sitemap.xml');
  const xml = [...docs.values()].join('');
  assert.equal((xml.match(/<url>/g) ?? []).length, 12);
  assert.equal((xml.match(/<lastmod>/g) ?? []).length, 11);
  assert.match(xml, /a&amp;b/);
  assert.doesNotMatch(xml, /withdrawn/);
  run(0);
  await assert.rejects(publishSitemap(binding, origin, 'empty', async () => {}));
  await assert.rejects(publishSitemap(binding, origin, 'r1', async () => {}, 50001));
  await assert.rejects(publishSitemap(binding, origin, 'r1', async () => {}, 1, 80));
});

test('paginate beyond two D1 batches, obey byte limits and never promote after a failed write', async (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(block('sql'));
  const insert = db.prepare("INSERT INTO sitemap_entries (revision,path) VALUES ('bulk',?)");
  for (let i = 0; i < 1001; i++) insert.run('/items/' + i);
  const seen = [];
  const binding = {
    prepare(sql) {
      return {
        bind(...args) {
          seen.push(args[1]);
          return { all: async () => ({ results: db.prepare(sql).all(...args) }) };
        },
      };
    },
  };
  const { publishSitemap } = await import(
    'data:text/javascript,' + encodeURIComponent(block('js'))
  );
  const paths = new Set();
  let count = 0;
  await publishSitemap(
    binding,
    origin,
    'bulk',
    async (name, xml) => {
      if (name === 'sitemap.xml') {
        assert.equal((xml.match(/<sitemap>/g) ?? []).length, count);
        return;
      }
      count++;
      assert.ok(Buffer.byteLength(xml) <= 900);
      for (const [, path] of xml.matchAll(/<loc>(.*?)<\/loc>/g)) paths.add(path);
    },
    50000,
    900,
  );
  assert.ok(count > 3);
  assert.equal(paths.size, 1001);
  assert.equal(seen.length, 4);
  assert.equal(new Set(seen).size, 4);
  const writes = [];
  await assert.rejects(
    publishSitemap(
      binding,
      origin,
      'bulk',
      async (name) => {
        writes.push(name);
        if (writes.length === 2) throw Error('writer failed');
      },
      50,
    ),
    /writer failed/,
  );
  assert.equal(writes.length, 2);
  assert.ok(!writes.includes('sitemap.xml'));
});

test('enforce XML limits and decode UTF-8 characters across chunks', async () => {
  const { readSitemap } = await import('../15-site-generation/_sitemap.mjs');
  const buf = Buffer.from(urls(['/café']));
  const pages = await readSitemap(
    () => [buf.subarray(0, buf.indexOf(195) + 1), buf.subarray(buf.indexOf(195) + 1)],
    (x) => x,
  );
  assert.ok(pages.has('/caf%C3%A9'));
  const over = Buffer.from(urls(Array.from({ length: 50001 }, (_, i) => '/i' + i)));
  await assert.rejects(
    readSitemap(
      () => [over],
      (x) => x,
    ),
    /Too many sitemap entries/,
  );
  const megabyte = Buffer.alloc(1024 * 1024, 32);
  await assert.rejects(
    readSitemap(
      () => [Buffer.from('<urlset>'), ...Array(50).fill(megabyte)],
      (x) => x,
    ),
    /Oversized sitemap file/,
  );
  await assert.rejects(
    readSitemap(
      () => [Buffer.from([255])],
      (x) => x,
    ),
    /encoded data/i,
  );
});

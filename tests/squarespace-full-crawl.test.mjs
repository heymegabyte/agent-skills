import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../15-site-generation/squarespace-full-crawl.mjs', import.meta.url));
const origin = 'https://archive.example';
const a = { id: 'one', fullUrl: '/blog/a', publishOn: 1000, body: '<p>Original</p>' };
const b = { id: 'two', fullUrl: origin + '/blog/b/', publishOn: 2000, body: '<p>Later</p>' };
const page = (items, pagination = { nextPage: false }) => ({ items, pagination });
const xml = (...paths) => '<urlset>' + paths.map(path => '<url><loc>' + origin + '/blog/' + path + '</loc></url>').join('') + '</urlset>';

function run(t, responses, success = false, env = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'archive-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const output = join(dir, 'posts.json');
  writeFileSync(output, 'prior');
  const stub = join(dir, 'offline.mjs');
  writeFileSync(stub, `
    import { appendFileSync } from 'node:fs';
    const responses = ${JSON.stringify(responses)};
    globalThis.fetch = async (input, options) => {
      appendFileSync('requests', JSON.stringify([String(input), options?.redirect, !!options?.signal]) + '\\n');
      const response = responses.shift();
      if (response === undefined) throw Error('Unexpected request');
      if (response === null) return new Response('', {status:503});
      return new Response(typeof response === 'string' ? response : JSON.stringify(response));
    };
  `);
  const result = spawnSync(process.execPath, ['--import', stub, script], {
    cwd: dir, timeout: 5000, encoding: 'utf8', env: { DOMAIN: origin, SLEEP_MS: '0', ...env },
  });
  assert.ifError(result.error);
  assert.equal(result.status, success ? 0 : 1, result.stderr);
  if (!success) assert.equal(readFileSync(output, 'utf8'), 'prior');
  assert.deepEqual(readdirSync(dir).filter(name => !['requests', 'offline.mjs', 'posts.json'].includes(name)), []);
  return { dir, output, result };
}

test('explicit cursor, overlapping posts, index and exact paths', t => {
  const { dir, output } = run(t, [
    page([b], { nextPage: true, nextPageOffset: '987' }), page([b, a]),
    '<sitemapindex><sitemap><loc>' + origin + '/posts.xml</loc></sitemap></sitemapindex>',
    xml('a/', 'b'),
  ], true);
  assert.deepEqual(JSON.parse(readFileSync(output)), [b, a]);
  const requests = readFileSync(join(dir, 'requests'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(requests, ['/blog?format=json&offset=0', '/blog?format=json&offset=987', '/sitemap.xml', '/posts.xml']
    .map(path => [origin + path, 'error', true]));
});

test('legacy timestamp fallback ends at an empty page', t => {
  const { output } = run(t, [{ items: [a] }, { items: [] }, xml('a')], true);
  assert.deepEqual(JSON.parse(readFileSync(output)), [a]);
});

test('missing or inconsistent sitemap never replaces the archive', t => {
  for (const sitemap of [xml('different'), null, '<html/>', xml('a', 'a'), xml('a').replace(origin, 'https://other.example')]) {
    run(t, [{ items: [a] }, { items: [] }, sitemap]);
  }
});

test('reject incomplete, duplicate and off-origin records', t => {
  for (const items of [[], [{}], [{ ...a, body: undefined }], [a, { ...a, id: 'conflict' }],
    [a, { ...a, fullUrl: '/blog/b' }], [{ ...a, fullUrl: 'https://other.example/blog/a' }]]) {
    run(t, [page(items), xml('a')]);
  }
});

test('reject malformed pages and cursor cycles', t => {
  for (const response of [{}, page([], { nextPage: true }), page([a], { nextPage: 'false' }),
    page([a], { nextPage: true, nextPageOffset: 'bad' })]) run(t, [response, xml('a')]);
  const again = nextPageOffset => page([a], { nextPage: true, nextPageOffset });
  run(t, [again(10), again(20), again(10), xml('a')]);
});

test('invalid source settings fail before any request', t => {
  for (const env of [{ DOMAIN: origin + '/wrong' }, { DOMAIN: 'https://user@archive.example' }, { SLEEP_MS: '-1' }]) {
    assert.ok(!readdirSync(run(t, [], false, env).dir).includes('requests'));
  }
});

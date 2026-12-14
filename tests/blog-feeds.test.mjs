import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { readFeed } from '../15-site-generation/_blog-feeds.mjs';

async function server(t, routes) {
  const seen = [];
  const app = createServer((req, res) => {
    seen.push(req.url);
    const body = routes[req.url];
    if (typeof body === 'function') return body(res);
    if (body === undefined) res.statusCode = 404;
    res.end(body);
  });
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve));
  t.after(() => app.close());
  return { root: 'http://127.0.0.1:' + app.address().port, seen };
}

const item = `<item><title>One &amp; Two</title><link>/post/1</link><dc:creator>A</dc:creator>
  <pubDate>Wed, 15 Jan 2025 11:12:13 +0200</pubDate>
  <description>Short</description>
  <content:encoded><![CDATA[<p>Hello <strong>world</strong>!</p><script>bad()</script>
  <style>hidden</style><template>ignored</template><p>A &amp; B<img src="photo.jpg"></p>]]></content:encoded>
</item>`;
const rss = (content) => `<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"
 xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>${content}</channel></rss>`;

test('direct RSS preserves the query, extracts complete HTML and resolves relative images', async (t) => {
  const path = '/news?format=rss&tag=a%20b';
  const { root, seen } = await server(t, { [path]: rss(item) });
  assert.deepEqual(await readFeed(root + path), [
    {
      title: 'One & Two',
      link: root + '/post/1',
      author: 'A',
      pubDate: '2025-01-15T09:12:13.000Z',
      text: 'Hello world!\nA & B',
      imageUrl: root + '/post/photo.jpg',
    },
  ]);
  assert.deepEqual(seen, [path]);
});

test('discover namespaced Atom and honor XML base, alternate link, published and author', async (t) => {
  const { root, seen } = await server(t, {
    '/': '<!DOCTYPE html><html><body>Home</body></html>',
    '/atom.xml': `<a:feed xmlns:a="http://www.w3.org/2005/Atom" xml:base="/news/">
    <a:author><a:name>Publisher</a:name></a:author><a:entry>
    <a:title>R&amp;D</a:title><a:link rel="self" href="/feed/1"/><a:link href="story"/>
    <a:published>2024-02-29T00:00:00Z</a:published><a:updated>2025-01-01T00:00:00Z</a:updated>
    <a:content type="html">&lt;p&gt;Actual text&lt;img src="/hero.png"&gt;&lt;/p&gt;</a:content>
    </a:entry></a:feed>`,
  });
  const [row] = await readFeed(root);
  assert.equal(row.link, root + '/news/story');
  assert.equal(row.author, 'Publisher');
  assert.equal(row.text, 'Actual text');
  assert.equal(row.imageUrl, root + '/hero.png');
  assert.equal(row.pubDate, '2024-02-29T00:00:00.000Z');
  assert.equal(seen.at(-1), '/atom.xml');
});

test('Atom XHTML and plain text retain paragraph boundaries and literal brackets', async (t) => {
  const { root } = await server(t, {
    '/articles': `<feed xmlns="http://www.w3.org/2005/Atom">
  <entry><title>Title</title><updated>2026-10-01T10:00:00Z</updated><link href="/1"/>
  <content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><p>One</p><p>Two</p></div></content></entry>
  <entry><title>Title 2</title><updated>2026-10-01T10:00:00Z</updated><link href="/2"/>
  <summary>Code &lt;div&gt;</summary></entry></feed>`,
  });
  assert.deepEqual(
    (await readFeed(root + '/articles')).map((post) => post.text),
    ['One\nTwo', 'Code <div>'],
  );
});

test('Squarespace JSON fallback handles milliseconds and absolute links', async (t) => {
  const { root } = await server(t, {
    '/blog?format=json-pretty': JSON.stringify({
      items: [
        {
          title: 'Event',
          fullUrl: 'https://example.org/event',
          publishOn: Date.UTC(2025, 0, 2),
          body: '<p>Welcome!</p>',
          author: { displayName: 'Editor' },
          assetUrl: '/photo.webp',
        },
      ],
    }),
  });
  const [row] = await readFeed(root);
  assert.equal(row.link, 'https://example.org/event');
  assert.equal(row.text, 'Welcome!');
  assert.equal(row.author, 'Editor');
  assert.equal(row.pubDate, '2025-01-02T00:00:00.000Z');
  assert.equal(row.imageUrl, root + '/photo.webp');
});

test('invalid, incomplete or oversized feeds never return partial records', async (t) => {
  const routes = { '/blog?format=rss': rss(item) };
  const { root } = await server(t, routes);
  for (const input of [
    rss(''),
    rss(item + item.replace('15 Jan', '31 Feb')),
    rss(item.replace(/<pubDate>.*?<\/pubDate>/, '')),
    rss(item.replace('/post/1', 'javascript:void(0)')),
    rss(item).slice(0, -2),
    '{"items":[]}',
    '{"items":[{}]}',
    '{"items":',
    '<!DOCTYPE rss>' + rss(item),
    rss(item.replace('Hello', 'x'.repeat(8 * 1024 * 1024))),
  ]) {
    routes['/direct'] = input;
    await assert.rejects(readFeed(root + '/direct'));
  }
});

test('redirected feed uses final location for relative links', async (t) => {
  const { root } = await server(t, {
    '/from': (res) => {
      res.writeHead(302, { Location: '/news/feed' });
      res.end();
    },
    '/news/feed': rss(item.replace('/post/1', 'story')),
  });
  assert.equal((await readFeed(root + '/from'))[0].link, root + '/news/story');
});

test('do not replace a filtered feed with unrelated root entries', async (t) => {
  const { root, seen } = await server(t, { '/blog?format=rss': rss(item) });
  await assert.rejects(readFeed(root + '/blog?format=rss&category=events'));
  assert.deepEqual(seen, ['/blog?format=rss&category=events']);
});

test('Atom media extensions cannot replace the body and invalid calendar values fail', async (t) => {
  const routes = {};
  const { root } = await server(t, routes);
  for (const date of [
    '2025-02-29T00:00:00Z',
    '2024-02-29T24:00:00Z',
    '2024-02-29T00:00:00+24:00',
    '2024-02-29T00:00:00Z',
  ]) {
    routes['/feed'] =
      `<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
    <entry><title>One</title><link href="/article"/><published>${date}</published>
    <media:content url="irrelevant"/><content>Correct</content></entry></feed>`;
    if (date === '2024-02-29T00:00:00Z')
      assert.equal((await readFeed(root + '/feed'))[0].text, 'Correct');
    else await assert.rejects(readFeed(root + '/feed'));
  }
});

test('reject partial HTTP responses and opaque RSS identifiers without a permalink', async (t) => {
  const { root } = await server(t, {
    '/partial': (res) => {
      res.writeHead(206);
      res.end(rss(item));
    },
    '/opaque': rss(item.replace('<link>/post/1</link>', '<guid isPermaLink="false">a4</guid>')),
    '/ok': rss(item.replace('<link>/post/1</link>', '<guid>https://example.org/a4</guid>')),
  });
  await assert.rejects(readFeed(root + '/partial'));
  await assert.rejects(readFeed(root + '/opaque'));
  assert.equal((await readFeed(root + '/ok'))[0].link, 'https://example.org/a4');
});

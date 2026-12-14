import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const guide = (name) =>
  readFileSync(new URL('../12-media-orchestration/' + name + '.md', import.meta.url), 'utf8');
const pipeline = guide('og-card-pipeline');
const generation = guide('og-image-generation');

async function example(source) {
  const code = source.match(/```js\n([\s\S]+?)\n```/);
  assert.ok(code, 'missing executable example');
  return import('data:text/javascript,' + encodeURIComponent(code[1]));
}

const bytes = Uint8Array.of(1, 2, 3);
const digest = createHash('sha256').update(bytes).digest('hex');
const key = 'cards/' + digest + '.jpg';
const record = {
  canonicalUrl: 'https://example.org/notes/',
  title: 'Poetry & “song”',
  description: 'A guide to <verse>',
  type: 'article',
  siteName: 'Arts',
  locale: 'en_US',
  alt: 'An open book beneath the title',
};

test('version the final bytes and preserve every social head field', async () => {
  const { cardKey } = await example(pipeline);
  const { socialMeta } = await example(generation);
  assert.equal(await cardKey(bytes), key);
  assert.notEqual(await cardKey(Uint8Array.of(1, 2, 4)), key);
  const tags = socialMeta(record, key);
  const fields = Object.fromEntries(tags.map((tag) => [tag.property ?? tag.name, tag.content]));
  assert.equal(Object.keys(fields).length, tags.length);
  const image = 'https://example.org/' + key;
  assert.deepEqual(fields, {
    'og:type': record.type,
    'og:url': record.canonicalUrl,
    'og:title': record.title,
    'og:description': record.description,
    'og:site_name': record.siteName,
    'og:locale': record.locale,
    'og:image': image,
    'og:image:secure_url': image,
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:type': 'image/jpeg',
    'og:image:alt': record.alt,
    'twitter:card': 'summary_large_image',
    'twitter:title': record.title,
    'twitter:description': record.description,
    'twitter:image': image,
    'twitter:image:alt': record.alt,
  });
  for (const tag of tags)
    assert.ok(tag.property?.startsWith('og:') || tag.name?.startsWith('twitter:'));
});

test('reject empty or over-budget data and incomplete preview inputs', async () => {
  const { cardKey } = await example(pipeline);
  const { socialMeta } = await example(generation);
  await cardKey(new Uint8Array(100000));
  for (const bad of [new Uint8Array(), new Uint8Array(100001), 'text'])
    await assert.rejects(cardKey(bad));
  for (const patch of [
    { alt: ' ' },
    { canonicalUrl: '/notes/' },
    { canonicalUrl: 'http://example.org/' },
  ])
    assert.throws(() => socialMeta({ ...record, ...patch }, key));
  assert.throws(() => socialMeta(record, 'cards/latest.jpg'));
});

test('serve exactly the version requested and keep failed reads uncached', async () => {
  const { serveCard } = await example(pipeline);
  const reads = [];
  const bucket = {
    async get(path) {
      reads.push(path);
      return {
        arrayBuffer: async () => bytes.buffer,
        httpEtag: '"v1"',
        size: bytes.length,
        httpMetadata: { contentType: 'image/jpeg' },
      };
    },
  };
  const result = await serveCard(bucket, key);
  assert.equal(result.status, 200);
  assert.deepEqual(new Uint8Array(await result.arrayBuffer()), bytes);
  assert.equal(result.headers.get('content-type'), 'image/jpeg');
  assert.equal(result.headers.get('etag'), '"v1"');
  assert.match(result.headers.get('cache-control'), /immutable/);
  for (const [storage, path, status] of [
    [bucket, 'cards/latest.jpg', 404],
    [{ get: async () => null }, key, 404],
    [
      {
        get: async () => {
          throw new Error('offline');
        },
      },
      key,
      503,
    ],
    [{ get: async () => ({ size: 0 }) }, key, 503],
    [
      {
        get: async () => ({
          arrayBuffer: async () => new Uint8Array(3).buffer,
          size: 3,
          httpMetadata: { contentType: 'image/jpeg' },
        }),
      },
      key,
      503,
    ],
  ]) {
    const failure = await serveCard(storage, path);
    assert.equal(failure.status, status);
    assert.equal(failure.headers.get('cache-control'), 'no-store');
  }
  assert.deepEqual(reads, [key]);
});

test('keep the production checks and retention rules explicit', () => {
  for (const source of [generation, pipeline]) {
    assert.match(source, /1200×630/);
    assert.match(source, /100KB/);
    assert.doesNotMatch(
      source,
      /@angular|as any|djb2|\/api\/og\?title=|cards\.twitter\.com\/validator/,
    );
  }
  assert.match(pipeline, /rollback/);
  assert.match(pipeline, /dry run/i);
  assert.match(generation, /validate-route-metadata\.mjs/);
});

test('compose the approved artwork and title using the full canvas and correct weight', async () => {
  const { cardSvg } = await example(generation);
  const logo = 'data:image/png;base64,AQID';
  const font = new Uint8Array([1, 2]).buffer;
  const satori = async (tree, options) => ({ tree, options });
  const { tree, options } = await cardSvg(satori, { title: record.title, logo, font });
  assert.equal(options.width, 1200);
  assert.equal(options.height, 630);
  assert.equal(options.fonts[0].data, font);
  assert.equal(options.fonts[0].weight, tree.props.children[1].props.style.fontWeight);
  assert.equal(tree.props.children[0].props.src, logo);
  assert.equal(tree.props.children[1].props.children, record.title);
  await assert.rejects(cardSvg(satori, { title: ' ', logo, font }));
});

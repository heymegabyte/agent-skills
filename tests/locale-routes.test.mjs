import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const doc = readFileSync(new URL('../06-build-and-slice-loop/internationalization.md', import.meta.url), 'utf8');
const code = doc.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing runnable guide example');
const { pages, editions } = await import('data:text/javascript,' + encodeURIComponent(code));

test('all equivalents share a reciprocal set, each with its own canonical URL', () => {
  const routes = pages(editions, 'en', ['en','es','ar']);
  assert.equal(routes.length, 3);
  for (const [i, p] of routes.entries()) {
    const item = editions[i];
    assert.equal(p.canonical, 'https://example.org/' + item.lang + '/' + encodeURIComponent(item.slug));
    assert.deepEqual(p.alternates, [...routes.map(x => [x.lang, x.canonical]), ['x-default', routes[0].canonical]]);
    assert.deepEqual(p.schema, { '@context': 'https://schema.org', '@type': 'WebPage',
      name: item.title, inLanguage: item.lang, url: p.canonical });
  }
  assert.equal(routes[1].title, 'Ayuda');
  assert.equal(routes[2].dir, 'rtl');
});

test('missing or ambiguous editions stop the build', () => {
  for (const patch of [{ title: ' ' }, { reviewed: false }, { lang: 'en_US' }, { lang: 'en' },
    { dir: 'auto' }, { slug: '..' }, { slug: 'edit?preview' }, { label: '' }]) {
    assert.throws(() => pages([editions[0], { ...editions[1], ...patch }], 'en', ['en','es']));
  }
  assert.throws(() => pages(editions, 'fr', ['en','es','ar']));
  assert.throws(() => pages([], 'en', []));
  assert.throws(() => pages(editions.slice(0, 2), 'en', ['en','es','ar']), /manifest/);
});

test('regional tags and localized slugs stay distinct and encoded once', () => {
  const regional = { ...editions[1], lang: 'es-mx', slug: 'información' };
  const [p] = pages([regional], 'es-MX', ['es-MX']);
  assert.equal(p.canonical, 'https://example.org/es-MX/informaci%C3%B3n');
  assert.throws(() => pages([regional, { ...regional, lang: 'es-MX' }], 'es-MX', ['es-MX']));
});

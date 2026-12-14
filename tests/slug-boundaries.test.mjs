import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SlugInputError,
  isValidSlug,
  slugify,
  slugifyCollision,
  unicodeNormalize,
} from '../template/utils/slug.ts';

test('preserve the complete word on the boundary and truncate only a long first word', () => {
  assert.equal(slugify('one two three', { maxLength: 7 }), 'one-two');
  assert.equal(slugify('one two three', { maxLength: 6 }), 'one');
  assert.equal(slugify('alphabet', { maxLength: 4 }), 'alph');
});

test('use unreserved punctuation for word breaks and numeric prefixes', () => {
  for (const separator of ['-', '_', '.', '~']) {
    assert.equal(slugify('!one + two!!', { separator }), 'one' + separator + 'two');
    assert.equal(slugify('42', { separator }), 'item' + separator + '42');
    assert.equal(slugify('one two three', { separator, maxLength: 6 }), 'one');
    assert.throws(() => slugify('!!!', { separator }), SlugInputError);
  }
});

test('reject unusable lengths and separators', () => {
  for (const maxLength of [NaN, Infinity, 2.5, 0, -1, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => slugify('example', { maxLength }), RangeError);
  }
  for (const separator of ['', '/', '#', '$&', '--', 'a', ' ']) {
    assert.throws(() => slugify('one two', { separator }), RangeError);
  }
});

test('numeric guard applies even when a longer phrase becomes digits', () => {
  assert.equal(slugify('123 title', { maxLength: 3, allowNumericOnly: true }), '123');
  assert.equal(slugify('123 title', { maxLength: 6 }), 'item-1');
  assert.equal(slugify('123456', { maxLength: 7 }), 'item-12');
});

test('remove marks outside the basic block and handle capital sharp S', () => {
  assert.equal(unicodeNormalize('a\u1ab0b\u20d0c'), 'abc');
  assert.equal(slugify('STRAẞE'), 'strasse');
  assert.equal(slugify('Café 🍋'), slugify('Cafe\u0301'));
  assert.throws(() => slugify('🍋'), SlugInputError);
});

test('default validator rejects overlong identifiers', () => {
  assert.equal(isValidSlug('a'.repeat(60)), true);
  assert.equal(isValidSlug('a'.repeat(61)), false);
});

test('reserve space for the actual suffix and recheck each shortened candidate', () => {
  const base = 'a'.repeat(57) + '-xy';
  const used = new Set([base]);
  for (let i = 2; i <= 10; i++) used.add('a'.repeat(57) + '-' + i);
  assert.equal(slugifyCollision(base, used), 'a'.repeat(57) + '-11');
  assert.equal(slugifyCollision('post', ['post', 'post-2']), 'post-3');
  assert.equal(slugifyCollision(base, []), base);
});

test('default output stays valid and idempotent across every supported route length', () => {
  for (let maxLength = 1; maxLength <= 60; maxLength++) {
    for (const text of ['123a', '123 title', '42', 'a b c', 'a'.repeat(64), 'Søren 🐈']) {
      const slug = slugify(text, { maxLength });
      assert.ok(isValidSlug(slug) && slug.length <= maxLength);
      assert.doesNotMatch(slug, /^\d+$/);
      assert.equal(slugify(slug, { maxLength }), slug);
    }
  }
});

import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(
  new URL('../15-site-generation/build-prompts.md', import.meta.url),
  'utf8',
);
const prompt = source.split(/^\x60{4}$/m)[1];

test('route changes survive direct requests and missing paths', () => {
  assert.doesNotMatch(prompt, /301 equivalents|\/\* \/index.html 200/);
  assert.match(prompt, /Location header/);
  assert.match(prompt, /unknown path.*404/);
});

test('search and image guidance respects actual content', () => {
  assert.doesNotMatch(source, /16%→54%|priority\+changefreq|alt text contains relevant keywords/);
  assert.match(prompt, /alt=""/);
  assert.match(prompt, /canonical.*indexable/);
});

test('offline and visual checks require evidence', () => {
  assert.match(prompt, /private.*no-store/);
  assert.match(prompt, /sign out.*offline/i);
  assert.match(prompt, /rendered screenshots/);
  assert.match(prompt, /@theme\.tools\/ui/);
});

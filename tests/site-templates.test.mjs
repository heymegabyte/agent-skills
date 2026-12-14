import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../15-site-generation/', import.meta.url);
const guide = readFileSync(new URL('template-system.md', root), 'utf8');
const prompt = readFileSync(new URL('build-prompts.md', root), 'utf8');

async function example(name) {
  const blocks = [...guide.matchAll(/^```js\n([\s\S]*?)^```$/gm)];
  const block = blocks.find(([, body]) => body.includes('export function ' + name + '('));
  assert.ok(block, 'Missing example for ' + name);
  return (await import('data:text/javascript,' + encodeURIComponent(block[1])))[name];
}

test('contact links keep verified international destinations and never guess a region', async () => {
  const href = await example('contactHref');
  assert.equal(href('+442079460018'), 'tel:+442079460018');
  assert.equal(href('+12025550123', 'sms', true), 'sms:+12025550123');
  assert.equal(href('+12025550123', 'sms'), null);
  for (const value of [null, 1234, '+02345', '020 7946 0018', '+12025550123 ext. 12', '+1234567890123456']) {
    assert.equal(href(value), null);
  }
});

test('language changes use published equivalents and omit unavailable translations', async () => {
  const href = await example('localeHref');
  const routes = { en: '/contact', es: '/es/contacto', ar: '/ar/تواصل' };
  assert.equal(href(routes, 'en'), '/contact');
  assert.equal(href(routes, 'es'), '/es/contacto');
  assert.equal(href(routes, 'ar'), '/ar/تواصل');
  for (const language of ['toString', 'fr']) assert.equal(href(routes, language), null);
});

test('review and donation prompts agree with the shared template', () => {
  for (const text of [guide, prompt]) {
    assert.doesNotMatch(text, /star-gate|js-reveal-loading|orgConnectId|defaultMonthly|pick a realistic monthly goal/i);
    assert.match(text, /same review and private feedback choices/i);
    assert.match(text, /affirmative consent/);
    assert.match(text, /DonationFormProps/);
  }
});

test('template links real checks and keeps the initial page readable', () => {
  const checks = new Set(guide.match(/validate-[\w-]+\.mjs/g));
  assert.ok(checks.has('validate-route-metadata.mjs'));
  for (const file of checks) assert.ok(existsSync(new URL(file, root)), file);
  assert.doesNotMatch(guide, /js-reveal-active|Atom 2\.0|NEXT_LOCALE|Minimum 4 pages/);
  assert.match(guide, /prefers-reduced-motion: no-preference/);
  assert.match(guide, /application\/atom\+xml/);
  assert.match(guide, /HeadContent/);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = name => readFileSync(new URL('../rules/' + name + '.md', import.meta.url), 'utf8');
async function example(text) {
  const match = text.match(/```js\n([\s\S]+?)\n```/);
  assert.ok(match, 'Expected a runnable JavaScript example');
  return import('data:text/javascript,' + encodeURIComponent(match[1]));
}

test('directions require explicit public approval and preserve literal address data', async () => {
  const { directions } = await example(read('google-maps-panels'));
  for (const approved of [undefined, false, 1, 'false']) {
    assert.equal(directions('Private address', approved), null);
  }
  for (const empty of [null, {}, '', '   ']) assert.equal(directions(empty, true), null);
  const text = 'A+B & Co, Montréal #5?origin=other';
  const target = new URL(directions(' ' + text + ' ', true));
  assert.equal(target.origin, 'https://www.google.com');
  assert.equal(target.pathname, '/maps/dir/');
  assert.deepEqual([...target.searchParams], [['api', '1'], ['destination', text]]);
  assert.equal(directions('x'.repeat(2050), true), null);
});

test('Neon capacity is branch scoped and the internal target is a distinct limit', () => {
  const rule = read('neon-database-conservation');
  assert.match(rule, /project → branch → database/);
  assert.match(rule, /500 databases per branch/);
  assert.match(rule, /100 databases.*planning target/i);
  assert.doesNotMatch(rule, /database → branch|total_dbs \/ 100/);
});

test('web sign-in uses the deployed origin and limits collected evidence', () => {
  const rule = read('oauth-client-provisioning');
  assert.match(rule, /baseURL/);
  assert.match(rule, /exact callback/);
  assert.match(rule, /dedicated test accounts/);
  assert.match(rule, /Omit credential fields/);
  assert.match(rule, /denied consent/i);
});

test('rank only valid musical references with stable tie breaking and unique IDs', async () => {
  const { favorites } = await example(read('suno-song-generation'));
  const data = {
    z: { plays: 7, shares: 0 }, a: { plays: 1, shares: 2 },
    b: { plays: 2, shares: 3 }, blank: null, bad: { plays: '50', shares: 1 },
    invalid: { plays: 99, shares: -1 }, huge: { plays: 1, shares: Number.MAX_SAFE_INTEGER },
  };
  assert.deepEqual(favorites(data), ['b', 'a', 'z']);
  assert.deepEqual(favorites(null), []);
  assert.deepEqual(favorites(Object.fromEntries(Array.from({ length: 8 }, (_, i) =>
    [String(i), { plays: i, shares: 1 }]))), ['7', '6', '5', '4', '3']);
});

test('music workflow protects account privacy and avoids accidental duplicate submissions', () => {
  const text = read('suno-song-generation');
  assert.doesNotMatch(text, /__session|__client|studio-api\.|suno-cookie|device-id|Bearer |@megabyte\.space/i);
  assert.match(text, /never request.*cookies/i);
  assert.match(text, /second take/i);
  assert.match(text, /before retrying/i);
  assert.match(text, /at creation and download/);
  assert.match(text, /commercial use/i);
});

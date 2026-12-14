import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(
  new URL('../08-deploy-and-runtime-verification/launch-day-sequence.md', import.meta.url),
  'utf8',
);
const load = async (index) => {
  const snippet = [...guide.matchAll(/^```js\n([\s\S]*?)^```/gm)][index];
  assert.ok(snippet, 'missing executable launch example');
  return import('data:text/javascript,' + encodeURIComponent(snippet[1]));
};

const target = { origin: 'https://example.org', deployment: 'd1', release: 'r1' };
const names = ['purge', 'edge', 'journeys', 'quality', 'discovery', 'monitoring', 'readback'];
const records = () =>
  names.map((name, i) => ({
    ...target,
    name,
    at: 101 + i,
    passed: true,
    evidence: 'proof-' + i,
  }));
const check = (decide, rows, overrides) =>
  decide({ ...target, deployedAt: 100, now: 110, maxAge: 20, ...overrides }, rows);

test('complete launch observations can be evaluated in any arrival order', async () => {
  const { ready } = await load(0);
  assert.equal(check(ready, records().reverse()), true);
  for (const name of names)
    assert.equal(
      check(
        ready,
        records().filter((row) => row.name !== name),
      ),
      false,
    );
  assert.equal(check(ready, [...records(), records()[0]]), false);
  const duplicate = records();
  duplicate[1] = duplicate[0];
  assert.equal(check(ready, duplicate), false);
});

test('reject evidence from a different release, invalid time or broken observation', async () => {
  const { ready } = await load(0);
  for (const patch of [
    { origin: 'https://other.example' },
    { deployment: 'd2' },
    { release: 'r0' },
    { at: 99 },
    { at: 111 },
    { at: NaN },
    { at: '101' },
    { passed: false },
    { passed: 'true' },
    { evidence: '  ' },
  ]) {
    const rows = records();
    Object.assign(rows[0], patch);
    assert.equal(check(ready, rows), false, JSON.stringify(patch));
  }
  for (const patch of [{ maxAge: 8 }, { now: NaN }, { deployedAt: -1 }, { deployment: '' }]) {
    assert.equal(check(ready, records(), patch), false);
  }
  const rows = records();
  rows.at(-1).at = 102;
  assert.equal(check(ready, rows), false);
  assert.equal(check(ready, Array(7)), false);
});

test('construct only the approved root property sitemap request with both path parameters encoded', async () => {
  const { submission } = await load(1);
  assert.deepEqual(submission('https://example.org/'), {
    method: 'PUT',
    url: 'https://www.googleapis.com/webmasters/v3/sites/https%3A%2F%2Fexample.org%2F/sitemaps/https%3A%2F%2Fexample.org%2Fsitemap.xml',
  });
  for (const value of [
    'sc-domain:example.org',
    'https://example.org/docs/',
    'https://example.org/?preview',
    'http://example.org/',
  ]) {
    assert.throws(() => submission(value));
  }
  assert.doesNotMatch(guide, /google\.com\/ping|sleep 5|purge_everything/);
});

test('the checklist requires every launch stage before communications', async () => {
  const checklist = readFileSync(
    new URL('../templates/launch-checklist.md', import.meta.url),
    'utf8',
  );
  const stages = [...checklist.matchAll(/^## Stage ([a-z]+)$/gm)].map((match) => match[1]);
  assert.deepEqual(stages, names);
  assert.ok(
    checklist.indexOf('## Approved communications') > checklist.indexOf('## Stage readback'),
  );
  assert.match(checklist, /Performance ≥90/);
  assert.match(checklist, /accessibility, SEO and best practices each ≥95/);
  assert.match(checklist, /Listmonk/);
  const { ready } = await load(0);
  const rows = records();
  rows[2].at = rows[0].at;
  assert.equal(check(ready, rows), false);
});

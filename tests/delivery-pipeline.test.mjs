import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

async function load(name) {
  const url = new URL('../08-deploy-and-runtime-verification/' + name + '.md', import.meta.url);
  const guide = readFileSync(url, 'utf8');
  assert.match(guide, /Actions disabled/);
  assert.doesNotMatch(guide, /inspect_pr_checks\.py|detailsUrl/);
  const code = guide.split('```js\n')[1]?.split('\n```')[0];
  assert.ok(code);
  return import('data:text/javascript,' + encodeURIComponent(code));
}

test('candidate evidence binds every shard to the exact revision and artifact', async () => {
  const { verify } = await load('ci-cd-pipeline');
  const plan = {
    revision: 'a'.repeat(40),
    digest: 'b'.repeat(64),
    required: ['unit', 'browser-1', 'browser-2'],
  };
  const reports = plan.required.map((name) => ({
    revision: plan.revision,
    digest: plan.digest,
    name,
    status: 'passed',
    evidence: name + '.json',
  }));
  assert.doesNotThrow(() => verify(plan, reports));
  for (const invalid of [
    [],
    reports.slice(1),
    [reports[0], reports[0], reports[2]],
    [...reports, reports[1]],
  ]) {
    assert.throws(() => verify(plan, invalid));
  }
  for (const patch of [
    { revision: 'c'.repeat(40) },
    { digest: 'f'.repeat(64) },
    { status: 'skipped' },
    { name: 'unknown' },
    { evidence: ' ' },
  ]) {
    assert.throws(() => verify(plan, [{ ...reports[0], ...patch }, ...reports.slice(1)]));
  }
  for (const required of [[], ['unit', 'unit', 'browser-2'], null]) {
    assert.throws(() => verify({ ...plan, required }, reports));
  }
});

test('migration receipts require an ordered prefix with matching digests', async () => {
  const { pending } = await load('ci-cd-pipeline');
  const a = { name: '001.sql', digest: 'a'.repeat(64) };
  const b = { name: '002.sql', digest: 'b'.repeat(64) };
  assert.deepEqual(pending([a, b], [a]), [b]);
  assert.deepEqual(pending([a, b], [a, b]), []);
  for (const applied of [[b], [a, b, a], [{ ...a, digest: b.digest }], null]) {
    assert.throws(() => pending([a, b], applied));
  }
  assert.throws(() => pending([a, a], []));
  assert.throws(() => pending([{ name: '001.sql' }], []));
});

test('PR inspection retains pending, skipped, unknown and cancelled evidence', async () => {
  const { inspect } = await load('gh-fix-ci');
  const check = { name: 'unit', bucket: 'pass', state: 'SUCCESS', link: '' };
  const scan = (rows) => inspect('org/repo', rows);
  assert.throws(() => scan([]));
  assert.throws(() => scan(null));
  assert.deepEqual(scan([check]), []);
  const buckets = ['pending', 'cancel', 'fail', 'skipping', 'other'];
  const findings = scan(buckets.map((bucket) => ({ ...check, bucket })));
  assert.deepEqual(
    findings.map((r) => r.bucket),
    buckets,
  );
  assert.equal(scan([{ ...check, state: 'NEUTRAL' }]).length, 1);
});

test('only matching GitHub.com repository run links produce a run ID', async () => {
  const { inspect } = await load('gh-fix-ci');
  const find = (link) =>
    inspect('org/repo', [{ name: 'test', state: 'FAILURE', bucket: 'fail', link }])[0];
  const base = 'https://github.com/org/repo/actions/runs/123';
  assert.equal(find(base).run, '123');
  assert.equal(find(base + '/job/456?pr=7').run, '123');
  for (const other of [
    base.replace('org/', 'other/'),
    base.replace('github.com', 'example.org'),
    base + '/extra',
    base.replace('https:', 'http:'),
    'unknown',
    undefined,
  ]) {
    assert.equal(find(other).run, null);
  }
});

test('shortened Git revisions cannot substitute for complete object IDs', async () => {
  const { verify } = await load('ci-cd-pipeline');
  for (const size of [7, 40, 45, 64]) {
    const candidate = { revision: 'a'.repeat(size), digest: 'b'.repeat(64), required: ['unit'] };
    const run = () =>
      verify(candidate, [{ ...candidate, name: 'unit', status: 'passed', evidence: 'unit.json' }]);
    if (size === 40 || size === 64) assert.doesNotThrow(run);
    else assert.throws(run);
  }
});

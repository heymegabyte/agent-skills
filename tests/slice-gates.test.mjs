import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const guides = ['06-build-and-slice-loop', '07-quality-and-verification'].map((dir) =>
  readFileSync(dir + '/build-breaking-rules.md', 'utf8'),
);
const home = {
  slice_id: 0,
  route: '/',
  role: 'homepage',
  started_at: '2026-02-01T00:00:00.000Z',
  ended_at: '2026-02-01T00:00:01.000Z',
  duration_ms: 1000,
  files_changed: ['app.tsx'],
  visual_score: 9,
  console_errors: [],
  broken_links: [],
  scope_cuts: [],
  cite_count: 1,
  recommendations_emitted: [],
};
function check(t, entries) {
  const root = mkdtempSync(join(tmpdir(), 'slice-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, '_slice_log.json'), JSON.stringify(entries));
  return spawnSync(process.execPath, ['15-site-generation/validate-slice-log.mjs', root], {
    encoding: 'utf8',
  });
}

test('accept a completed sequence and the documented example', (t) => {
  for (const log of [
    [home, { ...home, slice_id: 1, route: '/about', role: 'route' }],
    JSON.parse(guides[0].split('```json\n')[1]?.split('```')[0] ?? 'null'),
  ]) {
    const result = check(t, log);
    assert.equal(result.status, 0, result.stderr);
  }
});

test('reject missing, inconsistent or failing evidence', (t) => {
  for (const patch of [
    { route: '/about' },
    { duration_ms: 0 },
    { visual_score: 8.99 },
    { visual_score: 11 },
    { console_errors: ['error'] },
    { broken_links: ['/missing'] },
    { cite_count: -1 },
    { role: '' },
    { files_changed: [] },
    { started_at: '2026-02-30T00:00:00.000Z' },
    { scope_cuts: undefined },
  ]) {
    const result = check(t, [{ ...home, ...patch }]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /slice 0/i);
  }
  for (const log of [[], {}, [home, home], [null]]) assert.equal(check(t, log).status, 1);
});

test('guides name shipped tools and preserve approval boundaries', () => {
  for (const guide of guides) {
    for (const [file] of guide.matchAll(/validate-[a-z-]+\.mjs/g))
      assert.ok(existsSync('15-site-generation/' + file), file);
    assert.doesNotMatch(guide, /--env staging|forces scope-cut|budget_exhausted/);
  }
});

test('JSON-LD example preserves spaces, punctuation and Unicode separators', async () => {
  const code = guides[1].split('```js\n')[1]?.split('```')[0];
  assert.ok(code);
  const { serializeJsonLd } = await import('data:text/javascript,' + encodeURIComponent(code));
  const data = { name: 'A & B < C > D\u2028E\u2029F' };
  const encoded = serializeJsonLd(data);
  assert.deepEqual(JSON.parse(encoded), data);
  assert.doesNotMatch(encoded, /[<>&\u2028\u2029]/u);
});

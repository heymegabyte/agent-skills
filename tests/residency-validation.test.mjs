import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'smol-toml';

const cli = fileURLToPath(new URL('../bin/validate-data-residency.mjs', import.meta.url));
const uuid = '11111111-1111-4111-8111-111111111111';
const d1 = { binding: 'DB', database_id: uuid, database_name: 'demo' };
const r2 = { binding: 'FILES', bucket_name: 'demo', jurisdiction: 'eu' };

function project(t, files, policy) {
  const root = mkdtempSync(join(tmpdir(), 'residency-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, '.claude'));
  if (policy) writeFileSync(join(root, '.claude/data-residency.json'), policy);
  for (const [path, text] of Object.entries(files)) writeFileSync(join(root, path), text);
  return (status, ...args) => {
    const result = spawnSync(process.execPath, [cli, '--ci', '--root=' + root, ...args], {
      encoding: 'utf8', timeout: 5000, env: {}, input: '',
    });
    assert.equal(result.status, status, result.stderr + result.stdout);
    const rows = result.stdout.trim().split('\n').map(line => JSON.parse(line));
    assert.ok(rows.every(row => row.validator === 'validate-data-residency' && row.ts));
    return { rows, source: () => readFileSync(join(root, 'wrangler.toml'), 'utf8') };
  };
}

test('JSONC comments, URLs, trailing commas and named environments survive parsing', t => {
  const { rows } = project(t, { 'wrangler.jsonc': `{
    "vars":{"url":"https://example.org/","text":"/*keep*/"}, // comment
    "r2_buckets":[${JSON.stringify(r2)},],
    "env":{"preview":{"r2_buckets":[{"binding":"A","bucket_name":"a"},],},},
  }` })(1);
  assert.equal(rows[0].environment, 'preview');
  assert.equal(rows[0].binding, 'A');
  assert.equal(rows.at(-1).bindings, 2);
});

test('missing, ambiguous, malformed and duplicate inputs return errors', t => {
  for (const files of [{}, { 'wrangler.json': '{}', 'wrangler.toml': '' },
    { 'wrangler.toml': '[x' }, { 'wrangler.jsonc': '{"env":' },
    { 'wrangler.json': '{"env":{},}' }, { 'wrangler.jsonc': '{"env":{},"e\\u006ev":{}}' },
    { 'wrangler.json': '{"r2_buckets":null}' }, { 'wrangler.toml': '[[d1_databases]]' },
    { 'wrangler.json': '{"env":{"test":false}}' }, { 'wrangler.json': '{"r2_buckets":[null]}' }]) {
    assert.equal(project(t, files)(2).rows[0].status, 'error');
  }
});

test('policy and CLI values are explicit, validated and ordered', t => {
  const files = { 'wrangler.json': JSON.stringify({ r2_buckets: [r2] }) };
  for (const bad of ['{', '{}', '{"default":"skip","default":"eu"}', '{"default":"USA"}']) {
    project(t, files, bad)(2);
  }
  const run = project(t, files, '{"default":"skip"}');
  assert.equal(run(0).rows[0].status, 'skipped');
  assert.equal(run(1, '--jurisdiction=us').rows[0].id, 'wrong-jurisdiction');
  run(2, '--jurisdiction=skip');
  run(2, '--jurisdiction=eu', '--jurisdiction=us');
  run(2, '--typo');
});

test('D1 requires a matching recorded ID and distinguishes the preview database', t => {
  const files = { 'wrangler.json': JSON.stringify({ d1_databases: [{ ...d1, jurisdiction: 'eu' }] }) };
  assert.equal(project(t, files)(1).rows[0].id, 'unverified-d1');
  const policy = JSON.stringify({ default: 'eu', d1: { [uuid]: 'eu' } });
  assert.equal(project(t, files, policy)(0).rows[0].bindings, 1);
  project(t, files, policy)(1, '--jurisdiction=us');
  const preview = { ...d1, preview_database_id: '22222222-2222-4222-8222-222222222222' };
  const { rows } = project(t, { 'wrangler.json': JSON.stringify({ d1_databases: [preview] }) }, policy)(1);
  assert.equal(rows[0].target, 'preview_database_id');
});

test('TOML repair preserves adjacent tables, comments, CRLF and unresolved D1', t => {
  const text = `[[d1_databases]]
binding = 'DB'
database_id = '${uuid}'
[[env.prod.r2_buckets]] # docs
binding = 'FILES'
bucket_name = 'demo'
[env.prod.vars]
jurisdiction = 'us'
`.replaceAll('\n', '\r\n');
  const run = project(t, { 'wrangler.toml': text });
  const dry = run(1, '--fix', '--dry-run', '--jurisdiction=eu');
  assert.equal(dry.source(), text);
  assert.equal(dry.rows.filter(row => row.action === 'dry-run-would-fix').length, 1);
  const fixed = run(1, '--fix', '--jurisdiction=eu');
  const expected = parse(text);
  expected.env.prod.r2_buckets[0].jurisdiction = 'eu';
  assert.deepEqual(parse(fixed.source()), expected);
  assert.ok(fixed.source().includes('# docs\r\n'));
  assert.doesNotMatch(fixed.source(), /(?<!\r)\n/);
  assert.equal(fixed.rows.at(-1).violations, 1);
});

test('repair requires explicit jurisdiction in CI and never overwrites a mismatch', t => {
  const text = "[[r2_buckets]]\nbinding='A'\nbucket_name='a'\n";
  const run = project(t, { 'wrangler.toml': text });
  assert.equal(run(1, '--fix').source(), text);
  assert.equal(run(0, '--fix', '--jurisdiction=eu').rows.at(-1).status, 'fixed');
  assert.equal(run(0).rows[0].status, 'pass');
  const wrong = text + 'jurisdiction="us"\n';
  assert.equal(project(t, { 'wrangler.toml': wrong })(1, '--fix', '--jurisdiction=eu').source(), wrong);
});

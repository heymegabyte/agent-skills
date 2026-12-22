import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { canonicalSourceRevision, checkManagedPolicy, projectManagedPolicy } from '../bin/manage-policy-blocks.ts';

const fixture = name => readFileSync(new URL('../bin/__tests__/fixtures/prompt-policy-distribution/' + name, import.meta.url), 'utf8');
const contracts = JSON.parse(fixture('contracts.json'));
const canonical = fixture(contracts.canonical);
const target = fixture(contracts.cases.find(row => row.id === 'byte-preservation').target);
const project = (text, source = canonical) => projectManagedPolicy(text, source, canonicalSourceRevision(source));

test('legacy delimiters upgrade once and preserve unmanaged text', () => {
  const result = project(target);
  assert.equal(result.content, target.replace(/<!-- EMDASH:POLICY:BEGIN -->[^]*?<!-- EMDASH:POLICY:END -->/, result.block));
  assert.equal(project(result.content).changed, false);
});

for (const field of ['policy_id', 'version']) {
  for (const value of ['', 'one\n' + field + ': two']) {
    test('reject ' + (value ? 'duplicate ' : 'blank ') + field, () => {
      const source = canonical.replace(new RegExp('^' + field + ':.*$', 'm'), field + ': ' + value);
      assert.throws(() => project(target, source), { classification: 'invalid-canonical-policy' });
    });
  }
}

test('CRLF metadata and compact boundary render while the hash covers the original text', () => {
  const source = (canonical + '\n> First\n\n## Interpretation boundary\n\nSecond\n').replaceAll('\n', '\r\n');
  const result = project(target, source);
  assert.equal(result.metadata.digest, createHash('sha256').update(source).digest('hex'));
  assert.match(result.block, /-->\nFirst\n\nSecond\n<!--/);
  assert.equal(checkManagedPolicy(result.content, source, canonicalSourceRevision(source)).changed, false);
});

test('damaged digest metadata cannot be repaired as a bare legacy block', () => {
  const damaged = project(target).content.replace(/sha256:[a-f0-9]+/, 'sha256:short');
  assert.throws(() => project(damaged), { classification: 'missing-managed-digest' });
});

function fixtureCli(t) {
  const dir = mkdtempSync(join(tmpdir(), 'policy blocks '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(import.meta.dirname, '..');
  const rev = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 5000 });
  assert.ifError(rev.error);
  assert.equal(rev.status, 0, rev.stderr);
  const source = join(root, 'bin/__tests__/fixtures/prompt-policy-distribution', contracts.canonical);
  const file = join(dir, 'target.md');
  function install(...extra) {
    const child = spawnSync(process.execPath, [
      join(import.meta.dirname, '../bin/manage-policy-blocks.ts'), 'install', '--in-place',
      '--target', file, '--canonical', source, '--source-root', root, '--expected-revision', rev.stdout.trim(), '--json', ...extra,
    ], { cwd: dir, env: { HOME: dir, PATH: process.env.PATH }, encoding: 'utf8', timeout: 5000 });
    assert.ifError(child.error);
    return { code: child.status, receipt: JSON.parse(child.status === 0 ? child.stdout : child.stderr) };
  }
  return { file, install };
}

test('UTF-8 BOM and non-ASCII unmanaged bytes survive installation', t => {
  const { file, install } = fixtureCli(t);
  const text = '\uFEFF外\r\n' + target + '💡';
  writeFileSync(file, text);
  assert.equal(install().code, 0);
  assert.deepEqual(readFileSync(file), Buffer.from(project(text).content));
});

test('invalid UTF-8 target fails before an in-place write', t => {
  const { file, install } = fixtureCli(t);
  const input = Buffer.concat([Buffer.from([0xff]), Buffer.from(target)]);
  writeFileSync(file, input);
  assert.equal(install().receipt.classification, 'invalid-utf8');
  assert.deepEqual(readFileSync(file), input);
});

test('ambiguous or unknown CLI options leave both targets alone', t => {
  const { file, install } = fixtureCli(t);
  for (const options of [['--output', 'copy.md'], ['--target', file], ['--typo', 'ignored']]) {
    writeFileSync(file, target);
    assert.equal(install(...options).receipt.classification, 'invalid-arguments');
    assert.equal(readFileSync(file, 'utf8'), target);
  }
});

test('inline, partial and nested markers never authorize a replacement', t => {
  const { file, install } = fixtureCli(t);
  const begin = '<!-- EMDASH:POLICY:BEGIN -->';
  const end = '<!-- EMDASH:POLICY:END -->';
  for (const text of [
    'Example ' + begin + '\nKeep this\n' + end,
    begin + '\nKeep this\n' + end + ' in this example',
    '<!-- EMDASH:POLICY:BEGIN broken\nKeep this\n<!-- EMDASH:POLICY:END broken',
    begin + '\n<!--EMDASH:POLICY:BEGIN -->\nKeep this\n' + end,
    begin + '\n<!-- EMDASH:POLICY:END broken -->\nKeep this\n' + end,
    begin + '\nKeep this\n' + end + '\n<!-- EMDASH:POLICY:BEGIN',
  ]) {
    writeFileSync(file, text);
    const result = install();
    assert.equal(result.code, 1, text);
    assert.equal(result.receipt.classification, 'malformed-managed-block');
    assert.deepEqual(readFileSync(file), Buffer.from(text));
  }
});

test('a matching digest cannot authorize foreign or ambiguous metadata', () => {
  const installed = project(target).content;
  for (const value of [
    installed.replace('id="emdash-operational-core"', 'id="other"'),
    installed.replace(' digest=', ' extra-digest='),
    installed.replace(' digest=', ' id="other" digest='),
    installed.replace(' source-revision=', ' digest="second" source-revision='),
  ]) {
    assert.throws(() => project(value), /identity|metadata|digest/);
    assert.throws(() => checkManagedPolicy(value, canonical, canonicalSourceRevision(canonical)));
  }
});

test('invalid canonical fields and reserved body markers fail before rendering', () => {
  for (const value of [
    canonical.replace('version:', 'policy_version: 2.0.0\nversion:'),
    canonical.replace('1.0.0', 'invalid'),
    canonical.replace('version:', '"policy_id": second\nversion:'),
    canonical.replace('version:', 'version : 0.1.0\nversion:'),
    canonical.replace('version: ', 'version:'),
    canonical.replace('emdash-operational-core', 'another" id="other'),
    canonical + '\n<!-- EMDASH:POLICY:END -->\n',
    canonical.split('---\n').slice(0, 2).join('---\n') + '---\n',
  ]) assert.throws(() => project(target, value), { classification: 'invalid-canonical-policy' });
});

test('a standalone initial BOM and CRLF suffix survive an exact upgrade', () => {
  const text = '\uFEFF<!-- EMDASH:POLICY:BEGIN -->\r\nstale\r\n<!-- EMDASH:POLICY:END -->\r\n尾';
  const result = project(text);
  assert.equal(result.content, '\uFEFF' + result.block + '\r\n尾');
  assert.equal(project(result.content).changed, false);
});

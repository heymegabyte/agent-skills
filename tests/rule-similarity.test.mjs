import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function fixture(t, prefix = 'rule-test-') {
  const root = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const name of [
    'lib',
    'skill-router.py',
    'audit-rule-clusters.mjs',
    'suggest-pack-membership.mjs',
  ]) {
    cpSync(join(import.meta.dirname, '../bin', name), join(root, 'bin', name), { recursive: true });
  }
  mkdirSync(join(root, 'rules'));
  mkdirSync(join(root, '_packs'));
  const rule = (slug, text) => writeFileSync(join(root, 'rules', slug + '.md'), text);
  const pack = (name, ...ids) =>
    writeFileSync(
      join(root, '_packs', name + '.yml'),
      'name: ' +
        name +
        '\ndescription: Fixture\nmembers:\n' +
        ids.map((id) => '  - rules/' + id + '\n').join(''),
    );
  const run = (...args) =>
    spawnSync(process.execPath, [join(root, 'bin', args.shift() + '.mjs'), '--json', ...args], {
      encoding: 'utf8',
      timeout: 10000,
    });
  const report = (...args) => {
    const p = run(...args);
    assert.equal(p.status, 0, p.stderr);
    return JSON.parse(p.stdout);
  };
  rule('a', '---\ndescription: "before --- after"\n---\nAé😀');
  rule('b', 'xyz');
  rule('c', 'Ae\u0301😀');
  pack('mine', 'a', 'b');
  return { root, run, report, rule, pack };
}
const audit = 'audit-rule-clusters';
const suggest = 'suggest-pack-membership';

test('count zero overlaps, exclude shared members and normalize only bodies', (t) => {
  const { report } = fixture(t);
  assert.deepEqual(report(audit), {
    totalPairs: 2,
    top: [{ a: 'a', b: 'c', score: 1, recommendation: 'MERGE' }],
  });
});
test('encoded checkout paths and real orphan discovery', (t) => {
  const { report } = fixture(t, 'rule # % ');
  assert.deepEqual(report(suggest), [{ rule: 'c', suggestions: [{ pack: 'mine', score: 0.5 }] }]);
});
test('ignore current owners and never invent cross-rule trigrams', (t) => {
  const { pack, rule, report } = fixture(t);
  rule('d', 'ab');
  rule('e', 'c');
  rule('a', 'abc');
  pack('other', 'd', 'e');
  assert.deepEqual(report(suggest, '--rule', 'a'), [{ rule: 'a', suggestions: [] }]);
  pack('third', 'c');
  assert.deepEqual(report(suggest), []);
});
test('invalid options, missing rules and dangling pack references fail without a report', (t) => {
  const { run, pack } = fixture(t);
  for (const args of [
    [audit, '--typo'],
    [suggest, '--rule'],
    [suggest, '--rule', '../hidden'],
    [suggest, '--rule', 'unknown'],
    [suggest, '--rule', 'a', '--rule', 'c'],
  ]) {
    const result = run(...args);
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
  }
  pack('broken', 'ghost');
  assert.notEqual(run(audit).status, 0);
});
test('reject external rule aliases', (t) => {
  const { root, run } = fixture(t);
  symlinkSync(join(root, 'bin/skill-router.py'), join(root, 'rules/alias.md'));
  assert.notEqual(run(audit).status, 0);
});

test('packaged change history is validated but never compared', (t) => {
  const { pack, rule, report, run } = fixture(t);
  pack('history', 'CHANGELOG');
  assert.notEqual(run(audit).status, 0);
  rule('CHANGELOG', 'xyz');
  assert.equal(report(audit).totalPairs, 2);
  assert.deepEqual(report(suggest, '--rule', 'b'), [{ rule: 'b', suggestions: [] }]);
});

test('ties use slug order, cap the ranking and count every eligible pair', (t) => {
  const { rule, report } = fixture(t);
  for (const slug of 'abcdefgh') rule(slug, 'same body');
  const { totalPairs, top } = report(audit);
  assert.equal(totalPairs, 27);
  assert.equal(top.length, 10);
  assert.deepEqual(
    top.map((p) => p.a + p.b),
    ['ac', 'ad', 'ae', 'af', 'ag', 'ah', 'bc', 'bd', 'be', 'bf'],
  );
});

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
    'score-rule-impact.mjs',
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
      env: { ...process.env, HOME: root },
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

const impact = 'score-rule-impact';

test('impact credits visible incoming links and ignores body priority and metadata links', (t) => {
  const { rule, report } = fixture(t);
  rule('a', '---\ndescription: "[[c]]"\n---\npriority: 1\n[[a]] [[b]] [[rules/b.md#section|label]]');
  rule('b', '---\npriority: "2"\n---\n`[[a]]` <!-- [[c]] -->\n~~~\n[[a]]\n~~~');
  assert.deepEqual(report(impact).rules, [
    { slug: 'b', total: 43, crosslinks: 2, hooks: 0, packs: 1, priority: 2 },
    { slug: 'a', total: 25, crosslinks: 0, hooks: 0, packs: 1, priority: 0 },
    { slug: 'c', total: 5, crosslinks: 0, hooks: 0, packs: 0, priority: 0 },
  ]);
});

test('impact counts each matching hook once, caps contributions and supports encoded paths', (t) => {
  const { root, rule, pack, report } = fixture(t, 'score # % ');
  const hooks = join(root, '.claude/hooks');
  mkdirSync(hooks, { recursive: true });
  rule('run-fast', '---\npriority: 1\n---\nPolicy');
  rule('a', '[[run-fast]] '.repeat(6));
  pack('first', 'run-fast');
  pack('second', 'run-fast');
  for (const ext of ['py', 'sh', 'ts', 'mjs'])
    writeFileSync(join(hooks, 'policy.' + ext), 'run-fast run_fast run-fast');
  writeFileSync(join(hooks, 'noise.py'), 'rerun-fast run-fast-extra run_fast_extra');
  writeFileSync(join(hooks, 'notes.md'), 'run-fast');
  assert.deepEqual(report(impact).rules[0], {
    slug: 'run-fast',
    total: 95,
    crosslinks: 6,
    hooks: 4,
    packs: 2,
    priority: 1,
  });
});

test('impact rejects invalid options, dangling packs and hook aliases without emitting a ranking', (t) => {
  const { root, run, pack } = fixture(t);
  const reject = (...args) => {
    const result = run(impact, ...args);
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
  };
  reject('--typo');
  pack('broken', 'missing');
  reject();
  pack('broken', 'b');
  const hooks = join(root, '.claude/hooks');
  mkdirSync(hooks, { recursive: true });
  symlinkSync(join(root, 'bin/skill-router.py'), join(hooks, 'alias.py'));
  reject();
});

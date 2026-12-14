import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function audit(t, docs) {
  const dir = mkdtempSync(join(tmpdir(), 'rule audit # '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = join(dir, 'audit tools', 'audit-near-duplicates.mjs');
  const rules = join(dir, 'rules');
  mkdirSync(rules);
  mkdirSync(join(dir, 'audit tools'));
  copyFileSync(new URL('../bin/audit-near-duplicates.mjs', import.meta.url), cli);
  for (const [key, value] of Object.entries(docs)) writeFileSync(join(rules, key + '.md'), value);
  function run(...args) {
    const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    assert.ifError(result.error);
    return result;
  }
  function json() {
    const result = run('--ci', '--json');
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  }
  return { rules, run, json };
}

test('front matter requires complete delimiter lines and tolerates CRLF', t => {
  const header = '---  \r\nname: repeated metadata terms\r\n---suffix: extra repeated fields\r\n---\t\r\n';
  assert.equal(audit(t, { a: header + 'banana plum peach', b: header + 'radish leek carrot' }).json().pairs.length, 0);
  const opening = '----\nshared prose survives here\n---\n';
  assert.equal(audit(t, { a: opening + 'banana', b: opening + 'radish' }).json().pairs.length, 1);
});

test('fences honor marker, length, indentation, closer and end of file', t => {
  const fence = [
    '  ~~~js', 'same repeated example', '   ~~~~   ', '````js', '```',
    'more repeated text', '~~~~', '```` previous', '`````', '~~~', 'unterminated shared tail',
  ].join('\n');
  const { json } = audit(t, { a: 'banana plum peach\n' + fence, b: 'radish leek carrot\n' + fence });
  assert.equal(json().pairs.length, 0);
  const visible = 'inline ``` keep these shared words ``` here';
  assert.equal(audit(t, { a: visible, b: 'keep these shared words' }).json().pairs.length, 1);
});

test('canonical Unicode tokens and equal topic frequencies are deterministic', t => {
  const { json } = audit(t, { a: 'Привіт Ранок Україна', b: 'привіт ранок Украі\u0308на' });
  assert.deepEqual(json().pairs, [{
    a: 'rules/a.md', b: 'rules/b.md', jaccard: 1, sharedTopWords: ['привіт', 'ранок', 'україна'],
  }]);
  const [pair] = audit(t, { a: 'zulu kilo beta alpha', b: 'zulu kilo beta alpha' }).json().pairs;
  assert.deepEqual(pair.sharedTopWords, ['alpha', 'beta', 'kilo']);
});

test('the exact threshold is inclusive and rounding never promotes a pair', t => {
  const words = Array.from({ length: 103 }, (_, i) => 'word' + i);
  for (const [length, count] of [[102, 1], [103, 0]]) {
    const report = audit(t, { a: words.slice(0, 5).join(' '), b: words.slice(0, length).join(' ') }).json();
    assert.deepEqual(report.summary, { filesScanned: 2, pairsCompared: 1, candidateCount: count, threshold: 0.03 });
    if (count) assert.equal(report.pairs[0].jaccard, 0.03);
  }
});

test('repeated triples count once, empty rules never match and human mode stays advisory', t => {
  const { run, json } = audit(t, {
    b: 'alpha beta gamma alpha beta gamma', a: 'alpha beta gamma', x: '', y: 'of an as',
  });
  const report = json();
  assert.equal(report.summary.pairsCompared, 6);
  assert.equal(report.pairs.length, 1);
  assert.equal(report.pairs[0].jaccard, 0.3333);
  const result = run('--ci');
  assert.equal(result.status, 0);
  assert.match(result.stdout, /0\.333 .*rules\/a\.md .*rules\/b\.md/);
});

test('scan counts only immediate regular Markdown files', t => {
  const { rules, json } = audit(t, { a: 'melon plum peach' });
  mkdirSync(join(rules, 'nested.md'));
  symlinkSync('a.md', join(rules, 'alias.md'));
  writeFileSync(join(rules, 'other.txt'), 'melon plum peach');
  assert.equal(json().summary.filesScanned, 1);
});

test('large advisory output drains into a pipe and equal pairs sort by path', t => {
  const docs = Object.fromEntries(Array.from({ length: 90 }, (_, i) => ['doc' + i, 'same repeated phrase']));
  const { summary, pairs } = audit(t, docs).json();
  assert.equal(summary.candidateCount, 4005);
  assert.equal(pairs.length, summary.candidateCount);
  const paths = pairs.map(p => [p.a, p.b].join(' '));
  assert.deepEqual(paths, [...new Set(paths)].sort());
});

test('unknown switches return usage failure without a fake report', t => {
  const result = audit(t, {}).run('--jsno');
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /--jsno/);
});

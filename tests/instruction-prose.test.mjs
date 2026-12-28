import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

function fixture(t, docs, ancestor = 'project') {
  const root = mkdtempSync(join(tmpdir(), 'instruction audit # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  // An ancestor of the checkout may happen to have the name of an excluded directory.
  const project = join(root, ancestor, 'checkout');
  const cli = join(project, 'bin', 'audit-instruction-files.mjs');
  const rules = join(project, 'rules');
  mkdirSync(dirname(cli), { recursive: true });
  mkdirSync(rules);
  copyFileSync(new URL('../bin/audit-instruction-files.mjs', import.meta.url), cli);
  for (const [name, content] of Object.entries(docs)) {
    const file = join(rules, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  function run(...args) {
    const result = spawnSync(process.execPath, [cli, ...args], {
      cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 15000,
    });
    assert.ifError(result.error);
    return result;
  }
  function report(status = 0, ...args) {
    const result = run('--json', ...args);
    assert.equal(result.status, status, result.stderr);
    return JSON.parse(result.stdout);
  }
  return { run, report, rules };
}

test('walks regular files in order and limits exclusions to the rules directory', t => {
  const { rules, report } = fixture(t, {
    'z.md': '', 'a/b.md': 'Keep this.', 'a/_archived/n.md': 'Please', 'a/principles-incident-log.md': 'Please',
  }, '_archived');
  symlinkSync(join(rules, 'z.md'), join(rules, 'linked.md'));
  const data = report(0, '--ci');
  assert.deepEqual(data.summary, { filesScanned: 2, filesExcluded: 2, budgetHigh: 0, hedgeCount: 0, fillerCount: 0 });
  assert.deepEqual(data.budget.map(b => b.file), ['rules/a/b.md', 'rules/z.md']);
  assert.equal(data.budget[1].lines, 0);
});

test('line budgets handle LF, CRLF, CR and terminal newlines independently of token estimates', t => {
  const { report } = fixture(t, {
    'a.md': 'x\n'.repeat(200), 'b.md': 'x\r\n'.repeat(200), 'c.md': 'x\r'.repeat(200) + 'x',
    'd.md': '~~~\n' + 'z\n'.repeat(498) + '~~~\n', 'e.md': '~~~\n' + 'z\n'.repeat(500),
  });
  const data = report(1, '--ci');
  assert.deepEqual(data.budget.map(b => [b.lines, b.proseLines, b.codeLines, b.flagged]), [
    [200, 200, 0, false], [200, 200, 0, false], [201, 201, 0, true], [500, 0, 500, false], [501, 0, 501, true],
  ]);
  assert.equal(data.summary.budgetHigh, 2);
  assert.equal(data.budget[0].estTokens, 100);
});

test('front matter and variable fences preserve physical source numbers', t => {
  const lines = [
    '--- ', 'name: please', '---suffix: should', '---', '  ~~~md', 'please', '   ~~~~ ',
    '````ts', '```', 'please', '~~~', '```` trailing', 'should', '`````', 'Should finish.', '~~~', 'please',
  ];
  const { report } = fixture(t, { 'a.md': lines.join('\r\n'), 'b.md': '---\nPlease act.' });
  const data = report(1, '--ci');
  assert.equal(data.budget[0].codeLines, 12);
  assert.deepEqual(data.hedges, [{ file: 'rules/a.md', line: 15, text: 'Should finish.', word: 'Should', confidence: 'MEDIUM' }]);
  assert.deepEqual(data.filler.map(f => [f.file, f.line]), [['rules/b.md', 2]]);
});

test('only real line directives apply and repeated comments compose', t => {
  const { report } = fixture(t, { 'a.md': [
    'Please `<!-- validator-ignore -->` should',
    'Please should <!-- validator-ignore: filler --> <!-- validator-ignore: hedge -->',
    'Please should <!-- validator-ignore: filler, hedge -->',
    'Please should <!-- validator-ignore: hedge -->',
    'Please should <!-- validator-ignore: filler -->',
    'Please should <!-- validator-ignore -->',
    '<!-- Please should -->',
    'Please should <!-- validator-ignore: unknown -->',
    '<!-- Please',
    'should --> Please',
    'Please should <!-- validator-ignore: filler|hedge -->',
  ].join('\n') });
  const result = report();
  assert.deepEqual(result.filler.map(f => f.line), [1, 4, 8, 10]);
  assert.deepEqual(result.hedges.map(f => f.line), [1, 5, 8]);
});

test('inline examples and whole phrases respect punctuation and word boundaries', t => {
  const { report } = fixture(t, { 'a.md': [
    'Displeased. PLEASED. pleased. éclairplease. shouldering.',
    'do ``one ` please should ` two`` now',
    'it ```please `` should``` works',
    'Please, please. You should try to fix this.',
    'MAKE   SURE to verify as\tneeded.',
    'Unmatched ` please',
    'ple`code`ase',
    'make `this` sure',
    'try `this` to',
  ].join('\n') });
  const result = report();
  assert.deepEqual(result.filler.map(f => [f.line, f.phrase]), [[4, 'please'], [5, 'make sure'], [6, 'please']]);
  assert.deepEqual(result.hedges.map(f => f.line), [4, 5]);
});

test('advisory and blocking reports preserve statuses and drain large pipes', t => {
  const { run, report } = fixture(t, { 'a.md': 'You should act.' });
  assert.equal(report(0, '--ci').summary.hedgeCount, 1);
  const human = run('--ci');
  assert.equal(human.status, 0);
  assert.match(human.stdout, /MEDIUM +L1/);
  const large = fixture(t, { 'a.md': 'Please act.\n'.repeat(6000) });
  const result = large.report(1, '--ci');
  assert.equal(result.filler.length, 6000);
  assert.equal(result.filler.at(-1).line, 6000);
  assert.equal(large.report().summary.fillerCount, 6000);
});

test('unknown flags and an empty audit are operational failures', t => {
  for (const result of [fixture(t, { 'a.md': 'Please' }).run('--cj'), fixture(t, {}).run('--json')]) {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr.trim());
  }
});

test('isolated filler and budget failures remain distinct from process errors', t => {
  const filler = fixture(t, { 'a.md': 'Please test.' });
  assert.equal(filler.report(1, '--ci').summary.budgetHigh, 0);
  const budget = fixture(t, { 'a.md': 'One.\n'.repeat(201) });
  assert.equal(budget.report(1, '--ci').summary.fillerCount, 0);
  const report = budget.run();
  assert.match(report.stdout, /HIGH +rules\/a\.md/);
  assert.match(report.stdout, /lines=201 +prose=201 +code=0/);
  const missing = fixture(t, {});
  rmSync(missing.rules, { recursive: true });
  assert.equal(missing.run('--json').status, 2);
});

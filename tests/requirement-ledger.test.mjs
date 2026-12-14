import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/req.mjs', import.meta.url));

function project(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'ledger project '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const path = join(cwd, '.pcc', 'ledger', 'requirements.jsonl');
  const read = () => readFileSync(path, 'utf8');
  function run(status, ...args) {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', timeout: 10000 });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stderr || args.join(' '));
    return result;
  }
  run(0, 'add', '--title', 'One', '--priority', 'must');
  return { run, path, read };
}

test('update checks the resulting proof and commits all fields together', (t) => {
  const { run, read } = project(t);
  const before = read();
  assert.match(run(1, 'update', 'r1', '--status', 'closed', '--title', 'Changed').stderr, /acceptance/);
  assert.equal(read(), before);
  assert.match(run(1, 'update', 'R1', '--status', 'closed', '--add-acceptance', 'ok').stderr, /test/);
  assert.equal(read(), before);
  run(0, 'update', 'R1', '--status', 'closed', '--add-acceptance', 'ok', '--link-golden-path', 'gp');
  assert.equal(JSON.parse(read()).status, 'closed');
  assert.deepEqual(JSON.parse(read()).golden_paths, ['gp']);
});

test('blank or ambiguous input cannot manufacture a passing gate', (t) => {
  const { run, read } = project(t);
  const before = read();
  for (const args of [
    ['update', 'R1', '--link-test', '  '],
    ['update', 'R1', '--add-acceptance', '', '--link-test', 'x'],
    ['update', 'R1', '--status', 'closed', '--force'],
    ['add', '--title', 'a', '--title', 'b'],
    ['add', '--title', 'a', '--acceptance'],
    ['close', 'R1', '--force', 'false'],
    ['list', '--status', 'opne'],
  ]) run(1, ...args);
  assert.equal(read(), before);
  assert.equal(JSON.parse(run(2, 'cov', '--json').stdout).gate, 'fail');
});

test('duplicate IDs and malformed evidence abort reads and rewrites', (t) => {
  const { run, path, read } = project(t);
  const first = read();
  for (const row of [first, 'null', '{', ...['abc', [null], [' ']].map((tests) =>
    JSON.stringify({ ...JSON.parse(first), id: 'R-002', tests }))]) {
    writeFileSync(path, first + row);
    assert.match(run(1, 'coverage', '--json').stderr, /line 2/);
    run(1, 'add', '--title', 'Third');
    assert.equal(read(), first + row);
    assert.equal(existsSync(path + '.lock'), false);
  }
});

test('a competing writer keeps ownership and readers see the last commit', (t) => {
  const { run, path, read } = project(t);
  const before = read();
  writeFileSync(path + '.lock', 'pending');
  assert.match(run(1, 'add', '--title', 'Two').stderr, /lock/);
  assert.equal(readFileSync(path + '.lock', 'utf8'), 'pending');
  assert.equal(read(), before);
  assert.equal(JSON.parse(run(0, 'show', 'R1', '--json').stdout).title, 'One');
  rmSync(path + '.lock');
  run(0, 'add', '--title', 'Two', '--acceptance', 'x', '--acceptance', 'y');
  assert.deepEqual(JSON.parse(run(0, 'show', 'R2', '--json').stdout).acceptance, ['x', 'y']);
});

test('piped coverage includes the final ID even for large reports', (t) => {
  const { run, path, read } = project(t);
  const record = JSON.parse(read());
  const rows = Array.from({ length: 5000 }, (_, i) =>
    JSON.stringify({ ...record, id: 'R-' + String(i + 1).padStart(3, '0') }));
  writeFileSync(path, rows.join('\n') + '\n');
  const report = JSON.parse(run(2, 'coverage', '--json').stdout);
  assert.equal(report.must_uncovered.at(-1), 'R-5000');
  assert.equal(report.exit, 2);
});

test('large IDs retain precision and row previews retain whole code points', (t) => {
  const { run, path, read } = project(t);
  writeFileSync(path, JSON.stringify({ ...JSON.parse(read()), id: 'R-9007199254740992' }));
  run(0, 'add', '--title', 'x'.repeat(50) + '🌊abc');
  assert.equal(JSON.parse(run(0, 'show', 'r9007199254740993', '--json').stdout).id, 'R-9007199254740993');
  assert.match(run(0, 'ls').stdout, /🌊…/u);
});

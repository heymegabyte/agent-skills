// Include the standalone ownership probe in the catalog runner's test discovery.
import '../bin/change-ownership.test.mjs';
import assert from 'node:assert/strict';
import { spawnSync, execFile } from 'node:child_process';
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';

const cli = join(import.meta.dirname, '../bin/change-ownership.ts');
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'ownership-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'openspec/changes/demo');
  mkdirSync(dir, { recursive: true });
  const path = join(dir, 'owner.json');
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' });
  return { root, path, run, record: () => JSON.parse(readFileSync(path, 'utf8')) };
}

test('invalid claims cannot create or redirect ownership', t => {
  const { run, path } = fixture(t);
  for (const args of [['demo', '--owner', '  '], ['demo', '--owner', 'A', '--deps'],
    ['demo', '--owner', 'A', '--owner', 'B'], ['demo', '--owner', 'A', '--root'],
    ['demo', '--owner', 'A', 'extra'], ['demo/..', '--owner', 'A']]) {
    assert.equal(run('claim', ...args).status, 2, args.join(' '));
  }
  assert.equal(existsSync(path), false);
});

test('foreign records are preserved and minimal session records transfer', t => {
  const { run, path, record } = fixture(t);
  const original = { changeId: 'other', state: 'active', owner: 'A' };
  writeFileSync(path, JSON.stringify(original));
  assert.equal(run('release', 'demo', '--owner', 'A').status, 1);
  assert.deepEqual(record(), original);
  writeFileSync(path, JSON.stringify({ ...original, changeId: 'demo' }));
  assert.equal(run('transfer', 'demo', '--from', 'A', '--to', 'B').status, 0);
  assert.equal(record().handoff[0].to, 'B');
});

test('an occupied mutation guard blocks release and survives contention', t => {
  const { run, path, record } = fixture(t);
  assert.equal(run('claim', 'demo', '--owner', 'A').status, 0);
  mkdirSync(path + '.lock');
  assert.equal(run('release', 'demo', '--owner', 'A').status, 3);
  assert.equal(record().owner, 'A');
  assert.ok(existsSync(path + '.lock'));
});

test('transfer publishes a new file and keeps previous snapshots intact', t => {
  const { run, path, record } = fixture(t);
  assert.equal(run('claim', 'demo', '--owner', 'A', '--note', 'started').status, 0);
  const before = record();
  const snapshot = path + '.snapshot';
  linkSync(path, snapshot);
  assert.equal(run('transfer', 'demo', '--from', 'A', '--to', 'B').status, 0);
  assert.deepEqual(JSON.parse(readFileSync(snapshot, 'utf8')), before);
  assert.equal(record().note, 'started');
  assert.equal(existsSync(path + '.lock'), false);
});

test('concurrent successors cannot both take the same claim', async t => {
  const { run, root, record } = fixture(t);
  assert.equal(run('claim', 'demo', '--owner', 'A').status, 0);
  const attempts = await Promise.allSettled(['B', 'C'].map(to => promisify(execFile)(
    process.execPath, [cli, 'transfer', 'demo', '--from', 'A', '--to', to], { cwd: root },
  )));
  assert.deepEqual(attempts.map(r => r.reason?.code ?? 0).sort(), [0, 4]);
  assert.equal(record().handoff.length, 1);
  assert.equal(record().owner, attempts[0].status === 'fulfilled' ? 'B' : 'C');
});

test('same-owner retries verify explicit terms without rewriting the claim', t => {
  const { run, path } = fixture(t);
  const claim = (...args) => run('claim', 'demo', '--owner', 'A', ...args);
  assert.equal(claim('--areas', 'a,b', '--deps', 'first,second', '--note', 'start').status, 0);
  const original = readFileSync(path);
  for (const args of [[], ['--areas', ' b, a,b '], ['--deps', 'second,first'], ['--note', 'start']]) {
    assert.equal(claim(...args).status, 0);
  }
  for (const args of [['--areas', 'a,c'], ['--areas', 'b'], ['--deps', 'first'], ['--note', 'private-marker']]) {
    const result = claim(...args);
    assert.equal(result.status, 3);
    assert.doesNotMatch(result.stderr, /private-marker/);
  }
  assert.deepEqual(readFileSync(path), original);
  assert.equal(existsSync(path + '.lock'), false);
});

test('ownership commands reject ineffective options and transfers to the same instance', t => {
  const { run, path, record } = fixture(t);
  assert.equal(run('claim', 'demo', '--owner', 'A').status, 0);
  const original = readFileSync(path);
  for (const args of [
    ['transfer', 'demo', '--from', 'A', '--to', 'A'],
    ['transfer', 'demo', '--from', 'A', '--to', ' A '],
    ['transfer', 'demo', '--from', 'A', '--to', 'B', '--areas', 'other'],
    ['release', 'demo', '--owner', 'A', '--to', 'B'],
    ['claim', 'demo', '--owner', 'A', '--from', 'B'],
    ['show', 'demo', '--owner', 'B'],
    ['list', '--deps', 'other'],
  ]) {
    assert.equal(run(...args).status, 2, args.join(' '));
    assert.deepEqual(readFileSync(path), original);
    assert.equal(existsSync(path + '.lock'), false);
  }
  assert.equal(run('transfer', 'demo', '--from', 'A', '--to', 'B', '--note', 'true').status, 0);
  assert.equal(record().handoff[0].note, 'true');
});

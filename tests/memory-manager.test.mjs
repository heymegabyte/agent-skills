import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'memory manager '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const bin = join(root, 'a', 'b', 'c', 'bin');
  mkdirSync(bin, { recursive: true });
  const cli = join(bin, 'memory-manager.mjs');
  copyFileSync(new URL('../bin/memory-manager.mjs', import.meta.url), cli);
  const dir = join(root, 'agent-memory');
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], {
    env: { HOME: root }, cwd: root, encoding: 'utf8', timeout: 5000,
  });
  const ok = (...args) => {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const json = (...args) => JSON.parse(ok(...args));
  const store = (tier, text, extra = {}) => json('store', tier, JSON.stringify({ text, ...extra }));
  const put = (name, record) => {
    mkdirSync(join(dir, name), { recursive: true });
    writeFileSync(join(dir, name, record.id + '.json'), JSON.stringify(record));
  };
  const read = (name, id) => JSON.parse(readFileSync(join(dir, name, id + '.json'), 'utf8'));
  return { dir, run, ok, json, store, put, read };
}

const ago = days => Date.now() - days * 86400000;

test('normalized tags, duplicate terms, limits and malformed neighbours', t => {
  const { store, put, ok } = fixture(t);
  store('L2', 'first', { tags: ['café'], success: true });
  store('L2', 'second', { tags: ['beta', 'gamma'], success: true });
  store('L2', 'old', { tags: ['beta'], supersededBy: 'next' });
  put('semantic', { id: 'aaaaaaaaaaaa', tier: 'L2', text: 'broken', tags: null });
  const query = 'CAFE\u0301 beta gamma';
  const result = ok('retrieve', query);
  assert.match(result, /second\n.*first\n$/);
  assert.equal(ok('retrieve', query + ' café café'), result);
  assert.equal(ok('retrieve', query, '0'), '');
  assert.equal(ok('retrieve', query, '1'), result.split('\n')[0] + '\n');
});

test('invalid inputs fail before writes and explicit zero is preserved', t => {
  const { run, store, json } = fixture(t);
  for (const args of [['store', 'invalid', '{}'], ['store', 'L2', '{"text":"x","tags":[4]}'],
    ['retrieve', 'a', '-1'], ['prune', '2'], ['prune', '0junk'], ['promote', 'bad', 'L1']]) {
    assert.equal(run(...args).status, 1, args.join(' '));
  }
  assert.equal(json('stats').l1Count, 0);
  assert.equal(store('L2', 'zero', { baseConfidence: 0 }).confidence, 0);
});

test('decay respects observation dates and creates the first archive', t => {
  const { put, store, json, read, dir } = fixture(t);
  const entry = store('L2', 'stale', { success: true, baseConfidence: 1 });
  entry.updatedAt = entry.createdAt = ago(60);
  put('semantic', entry);
  const old = store('L1', 'expired');
  old.createdAt = old.updatedAt = ago(31);
  put('episodes', old);
  assert.equal(json('decay').archived, 1);
  const changed = read('semantic', entry.id);
  assert.equal(changed.updatedAt, entry.updatedAt);
  assert.ok(changed.confidence < entry.confidence);
  assert.equal(json('decay').decayed, 0);
  put('episodes', old);
  json('decay');
  assert.equal(readdirSync(join(dir, '_archived')).length, 2);
});

test('prune zero is a no-op and the first prune archives its selection', t => {
  const { put, store, json } = fixture(t);
  const prototype = store('L1', 'one');
  for (let i = 0; i < 10; i++) {
    put('episodes', { ...prototype, id: String(i).padStart(12, '0'), lastAccessedAt: ago(90) });
  }
  assert.equal(json('prune', '0').pruned, 0);
  assert.equal(json('prune', '1').archived, 2);
});

test('promotion preserves existing targets and handles missing ids', t => {
  const { store, run, ok, json } = fixture(t);
  const { id } = store('L1', 'one');
  assert.match(ok('promote', id, 'L1'), /to L2/);
  assert.equal(run('promote', id, 'L1').status, 1);
  store('L1', 'one');
  assert.equal(run('promote', id, 'L1').status, 1);
  assert.equal(json('stats').l1Count, 1);
});

test('consolidation counts new patterns once and keeps full facts', t => {
  const { store, put, json, read } = fixture(t);
  const fact = store('L2', '🌊'.repeat(501), { tags: ['same'] });
  const another = store('L2', 'other fact', { tags: ['same'] });
  const episode = store('L1', 'example', { tags: ['topic'] });
  for (let i = 0; i < 9; i++) {
    put('episodes', { ...episode, id: String(i).padStart(12, '0'), text: 'sample ' + i });
  }
  const first = json('consolidate');
  assert.equal(first.abstracts, 1);
  assert.equal(first.merges, 0);
  assert.equal(json('consolidate').abstracts, 0);
  assert.equal(json('stats').l2Count, 3);
  assert.equal(read('semantic', fact.id).text, fact.text);
  assert.equal(read('semantic', another.id).supersededBy, null);
});

test('duplicate facts point directly to the strongest representative', t => {
  const { store, put, read, json, ok } = fixture(t);
  const original = store('L2', 'duplicate', { success: true, baseConfidence: 0.8 });
  const ids = ['000000000000', '000000000001'];
  ids.forEach((id, index) => put('semantic', { ...original, id, baseConfidence: 0.2 + index / 10 }));
  assert.equal(json('consolidate').merges, 2);
  for (const id of ids) assert.equal(read('semantic', id).supersededBy, original.id);
  assert.equal(ok('retrieve', 'duplicate').trim().split('\n').length, 1);
  assert.equal(json('consolidate').merges, 0);
  assert.equal(json('stats').lastConsolidation.merges, 0);
});

test('fresh confidence governs archive decisions even near threshold', t => {
  const { store, put, json } = fixture(t);
  const record = store('L1', 'borderline', { success: true, baseConfidence: 0.298 });
  record.createdAt = record.updatedAt = ago(31);
  record.confidence = 0.151;
  put('episodes', record);
  assert.equal(json('decay').archived, 1);
});

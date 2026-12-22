import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

test('controller contains no embedded command runner', () => {
  assert.equal(
    readFileSync('bin/serene-convergence-loop.ts', 'utf8').includes('node:child_process'),
    false,
  );
});
import {
  assessRound,
  executeSereneConvergenceLoop,
  history,
} from '../bin/serene-convergence-loop.ts';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function batch(n = 1, eligible = true) {
  return {
    audit: 'snapshot-' + n,
    ideas: Array.from({ length: 15 }, (_, i) => ({
      id: i + 1,
      title: 'idea ' + i,
      before: 'baseline',
      certainty: 3,
      prevention: 2,
      safety: 2,
      impact: i === 0 && eligible ? 1 : 0.99,
    })),
  };
}
function fixture() {
  const calls = [];
  return {
    calls,
    audit: async (n) => batch(n, n === 2),
    authorize: async () => true,
    apply: async (i) => {
      calls.push(i.id);
    },
    verify: async (i) => ({ id: i.id, audit: i.audit, passed: true, after: 'observed' }),
  };
}
test('archive preserves all 465 source references and never asserts success', () => {
  const rows = history();
  assert.equal(rows.length, 31);
  let id = 0;
  for (const [index, row] of rows.entries()) {
    assert.equal(row.round, index + 4);
    assert.equal(row.ideas.length, 15);
    assert.equal(row.action, 'HISTORICAL_UNVERIFIED');
    for (const item of row.ideas) {
      assert.equal(item.id, ++id);
      assert.ok(item.line < item.end && item.end < row.line);
      assert.equal(item.confidence >= 8, index < 30);
    }
  }
  assert.equal(rows.at(-1).avgConfidence, 2.98);
});
test('invalid batches are rejected before the first side effect', async () => {
  for (const patch of [
    { id: 1 },
    { id: 1.2 },
    { title: ' IDEA 0 ' },
    { certainty: 3.01 },
    { safety: -1 },
    { impact: Infinity },
    { impact: 0.999 },
    { prevention: '3' },
    { before: '  ' },
    { passed: true },
  ]) {
    const input = batch();
    Object.assign(input.ideas[14], patch);
    const owner = fixture();
    owner.audit = async () => input;
    await assert.rejects(executeSereneConvergenceLoop(owner, 3));
    assert.deepEqual(owner.calls, []);
  }
  assert.throws(() => assessRound({ ...batch(), ideas: [] }));
});
test('reject missing and inherited ideas before asking for any authorization', async () => {
  for (const inherited of [false, true]) {
    const input = batch();
    const last = input.ideas[14];
    delete input.ideas[14];
    if (inherited) Object.setPrototypeOf(input.ideas, Object.assign([], { 14: last }));
    const owner = fixture();
    owner.audit = async () => input;
    owner.authorize = async (idea) => {
      owner.calls.push('authorize ' + idea.id);
      return true;
    };
    await assert.rejects(executeSereneConvergenceLoop(owner, 1), /Expected 15 ideas/);
    assert.deepEqual(owner.calls, []);
  }
});

test('keep the exact observation checked for a change', async () => {
  const owner = fixture();
  let reads = 0;
  owner.verify = async ({ audit, id }) => ({
    audit,
    id,
    passed: true,
    get after() {
      return ++reads === 1 ? '  observed  ' : 'baseline';
    },
  });
  const result = await executeSereneConvergenceLoop(owner, 2);
  assert.deepEqual(result.rounds[1].checked, [{ id: 1, after: 'observed' }]);
  assert.equal(reads, 1);
});

test('individual threshold and consecutive empty audits control termination', async () => {
  const owner = fixture();
  const result = await executeSereneConvergenceLoop(owner, 4);
  assert.equal(result.status, 'CONVERGED');
  assert.equal(result.rounds.length, 4);
  assert.equal(result.rounds[1].ideas[1].confidence, 7.99);
  assert.deepEqual(owner.calls, [1]);
  assert.equal((await executeSereneConvergenceLoop(fixture(), 1)).status, 'ROUND_LIMIT');
  await assert.rejects(
    executeSereneConvergenceLoop({ ...fixture(), audit: async () => batch(1, false) }, 2),
    /Reused/,
  );
});
test('denied, failed, unchanged and mismatched checks block advancement', async () => {
  for (const patch of [
    { passed: false },
    { id: 2 },
    { audit: 'stale' },
    { after: 'baseline' },
    { after: '' },
  ]) {
    const owner = fixture();
    const verify = owner.verify;
    owner.verify = async (i) => ({ ...(await verify(i)), ...patch });
    await assert.rejects(executeSereneConvergenceLoop(owner, 5));
    assert.deepEqual(owner.calls, [1]);
  }
  const owner = fixture();
  owner.authorize = async () => false;
  await assert.rejects(executeSereneConvergenceLoop(owner, 3), /authorization/);
  assert.deepEqual(owner.calls, []);
});
test('both CLIs support read-only plans and reject malformed arguments', (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'serene '));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const file = join(tmp, 'round data.json');
  writeFileSync(file, JSON.stringify(batch()));
  const invalid = join(tmp, 'invalid.json');
  const bytes = Buffer.from(JSON.stringify(batch()));
  bytes[bytes.indexOf('baseline')] = 0xff;
  writeFileSync(invalid, bytes);
  for (const prefix of [
    ['bin/serene-convergence-loop.ts'],
    ['control-plane/fleet-control.ts', 'converge'],
  ]) {
    const run = (...args) =>
      spawnSync(process.execPath, [...prefix, ...args], {
        encoding: 'utf8',
        timeout: 5000,
        env: { HOME: tmp, PATH: tmp },
      });
    const result = run('--input', file);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), assessRound(batch()));
    assert.deepEqual(JSON.parse(run('--history').stdout), history());
    for (const args of [
      ['--apply'],
      ['--input'],
      ['--input', file, '--history'],
      ['--input', import.meta.filename],
      ['--input', invalid],
      ['--history', '--history'],
    ]) {
      const r = run(...args);
      assert.equal(r.status, 2);
      assert.equal(r.stdout, '');
    }
  }
});

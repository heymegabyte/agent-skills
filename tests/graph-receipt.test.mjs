import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { linkSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const reader = fileURLToPath(new URL('../control-plane/rtk-codex-graph-receipt.py', import.meta.url));
const cloud = reader.replace('-receipt.py', '-cloud.py');
const stamp = '179622554496676561';
const binding = { repoId: 'repo', taskId: 'task', checkpointId: 'cp', checkout: '/private/checkout' };

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'graph receipt '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const admissions = join(root, 'admissions');
  mkdirSync(admissions, { mode: 0o700 });
  mkdirSync(join(root, 'logs'), { mode: 0o700 });
  function put(path, value) {
    writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value), { mode: 0o600 });
  }
  function add(index, traceId = index.toString(16).padEnd(32, '0')) {
    const id = 'a0000000-0000-0000-0000-' + String(index).padStart(12, '0');
    const folder = join(root, 'logs', id);
    mkdirSync(folder, { mode: 0o700 });
    const record = suffix => join(admissions, id + suffix);
    const admission = record('.json');
    const terminal = record('.terminal.json');
    const graph = record('.graph-receipt.json');
    const marker = record('.consumed');
    put(admission, { ...binding, runId: id, model: 'codex' });
    put(graph, binding);
    put(terminal, { ...binding, runId: id, exitCode: 0 });
    put(marker, '');
    put(join(folder, 'langfuse-delivery-' + stamp + '.json'), { traceId });
    const compute = join(folder, 'compute-' + stamp + '.json');
    const data = {
      runId: id, runtime: 'codex', requestedRuntime: 'codex', exitCode: 0, durationSeconds: 0.0001,
      codexCommandObservations: {
        completed_command_events: 2, explicit_rtk_eligible: 1, raw_eligible: 0,
        exact_output: 1, failed_or_declined: 0, unknown: 0,
      },
      codexProviderUsage: {
        input_tokens: 4, cached_input_tokens: 1, cache_write_input_tokens: 0,
        output_tokens: 2, reasoning_output_tokens: 1,
      },
      rtkCodexCollector: { rtk_version: '1.2.3', policy_sha256: 'a'.repeat(64), raw: 'private' },
      events: ['private'],
    };
    put(compute, data);
    return { id, admission, terminal, graph, marker, compute, data };
  }
  function python(args, input) {
    const result = spawnSync('python3', ['-I', '-S', '-B', ...args], {
      cwd: root, env: { PATH: process.env.PATH, HOME: root }, timeout: 10000, encoding: 'utf8', input,
    });
    assert.ifError(result.error);
    assert.doesNotMatch(result.stdout + result.stderr, /private|Traceback/);
    return result;
  }
  const run = (...args) => python([reader, '--root', root, ...args]);
  function reject(...args) {
    const result = run(...args);
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
  }
  return { root, add, put, run, python, reject };
}

test('host-default Codex admission projects only counters accepted by the offline importer', t => {
  const { add, put, run, python } = fixture(t);
  const row = add(1);
  put(row.admission, { ...binding, runId: row.id });
  const result = run(row.id);
  assert.equal(result.status, 0, result.stderr);
  const [receipt] = JSON.parse(result.stdout);
  assert.equal(receipt.duration_ms, 1);
  assert.deepEqual(receipt.provider_usage, row.data.codexProviderUsage);
  const check = python(['-c', 'import json, runpy, sys; runpy.run_path(sys.argv[1])["validated"](json.load(sys.stdin)[0])', cloud], result.stdout);
  assert.equal(check.status, 0, check.stderr);
});

test('blank selectors and zero derived span identifiers fail without raw diagnostics', t => {
  const { add, reject } = fixture(t);
  reject('');
  reject(add(1, '0'.repeat(16) + 'a'.repeat(16)).id);
});

test('host binding requires exact graph and terminal records and a unique marker', t => {
  const { root, add, put, reject } = fixture(t);
  const a = add(1);
  put(a.graph, { ...binding, runId: 'foreign' });
  reject(a.id);
  const b = add(2);
  put(b.terminal, { ...binding, runId: b.id, exitCode: 0, extra: true });
  reject(b.id);
  const c = add(3);
  linkSync(c.marker, join(root, 'shared'));
  reject(c.id);
});

test('host byte limit and exact identity apply even when all records agree', t => {
  const { add, put, reject } = fixture(t);
  for (const [i, field] of [{ taskId: ' ' }, { checkout: 'relative' }, { taskId: 'x'.repeat(16384) }].entries()) {
    const row = add(i + 1);
    const values = { ...binding, ...field };
    put(row.admission, { ...values, model: 'codex', runId: row.id });
    put(row.graph, values);
    put(row.terminal, { ...values, runId: row.id, exitCode: 0 });
    reject(row.id);
  }
});

test('discovery excludes linked or malformed runs without hiding a valid neighbor', t => {
  const { add, run, put } = fixture(t);
  const valid = add(1);
  const linked = add(2);
  rmSync(linked.graph);
  symlinkSync(valid.graph, linked.graph);
  const invalid = add(3);
  put(invalid.compute, JSON.stringify(invalid.data).replace('0.0001', '9'.repeat(500)));
  const result = run('--since-ns', '0');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).map(row => row.run_id), [valid.id]);
});

test('discovery rejects trace collisions across separate admissions', t => {
  const { add, reject } = fixture(t);
  add(1);
  add(2, '1'.padEnd(32, '0'));
  reject('--since-ns', '0');
});

test('byte limit applies even when the projected batch fits the row count limit', t => {
  const { add, reject } = fixture(t);
  for (let i = 1; i <= 128; i++) add(i, i.toString(16).padStart(16, '0') + 'a'.repeat(16));
  reject('--since-ns', '0');
});

test('non-JSON host values and duplicate names never count as admissions', t => {
  const { add, put, reject } = fixture(t);
  const row = add(1);
  const fields = JSON.stringify({ ...binding, runId: row.id, model: 'codex' }).slice(0, -1);
  for (const extra of ['"attempt":NaN', '"model":"codex"']) {
    put(row.admission, fields + ',' + extra + '}');
    reject(row.id);
  }
});

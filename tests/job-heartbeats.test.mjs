import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const guide = readFileSync('05-architecture-and-stack/heartbeat-polling.md', 'utf8');
function block(lang) {
  const content = guide.split('```' + lang + '\n')[1]?.split('```')[0];
  assert.ok(content, lang);
  return content;
}

function fixture(states) {
  let time = 1000;
  const calls = [];
  const persisted = new Map();
  async function once(name, callback) {
    if (!persisted.has(name)) persisted.set(name, structuredClone(await callback()));
    return structuredClone(persisted.get(name));
  }
  const step = {
    do: (name, options, callback) => once(name, callback),
    sleep: (name, ms) =>
      once(name, () => {
        calls.push(['sleep', ms]);
        time += ms;
      }),
  };
  const job = {
    start: async (key) => {
      calls.push(['start', key]);
      return { id: 'j1' };
    },
    status: async (id) => {
      calls.push(['read', id]);
      return states.shift();
    },
    verify: async (id, key) => {
      calls.push(['verify', id, key]);
      return true;
    },
  };
  const options = { key: 'site-42:run-51', deadline: 2500, interval: 500, maxPolls: 4 };
  return {
    calls,
    async run() {
      const { observe } = await import('data:text/javascript,' + encodeURIComponent(block('js')));
      return observe(step, job, options, () => time);
    },
    job,
    options,
    advance: (ms) => {
      time += ms;
    },
  };
}

test('persist one job identity and disallow incomplete success records', (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(block('sql'));
  const insert = db.prepare(
    'INSERT INTO build_jobs(operation_key,job_id,input_hash,deadline_ms) VALUES (?,?,?,?)',
  );
  insert.run('site:1', 'j1', 'v1', 30000);
  assert.throws(() => insert.run('site:1', 'j2', 'v2', 30000));
  assert.throws(() => db.exec("UPDATE build_jobs SET state='succeeded'"));
  db.exec("UPDATE build_jobs SET state='succeeded',artifact_key='results/a',file_count=1");
  assert.equal(db.prepare('SELECT state FROM build_jobs').get().state, 'succeeded');
});

test('replay returns verified metadata and never submits a second build', async () => {
  const f = fixture([
    { state: 'queued' },
    { state: 'running' },
    { state: 'succeeded', key: 'a', files: 3, debug: 'omit' },
  ]);
  const result = { state: 'succeeded', key: 'a', files: 3 };
  assert.deepEqual(await f.run(), result);
  f.advance(8000);
  assert.deepEqual(await f.run(), result);
  assert.deepEqual(f.calls, [
    ['start', 'site-42:run-51'],
    ['read', 'j1'],
    ['sleep', 500],
    ['read', 'j1'],
    ['sleep', 500],
    ['read', 'j1'],
    ['verify', 'j1', 'a'],
  ]);
});

test('poll count and elapsed deadline independently stop observation', async () => {
  const f = fixture(Array(5).fill({ state: 'running' }));
  f.options.maxPolls = 2;
  assert.equal((await f.run()).state, 'poll_limit');
  assert.equal(f.calls.filter(([op]) => op === 'sleep').length, 1);
  const late = fixture([]);
  late.advance(1500);
  assert.equal((await late.run()).state, 'deadline');
  assert.deepEqual(late.calls, []);
  const slow = fixture([]);
  slow.job.status = async () => {
    slow.advance(1501);
    return { state: 'running' };
  };
  assert.equal((await slow.run()).state, 'deadline');
  assert.ok(!slow.calls.some(([op]) => op === 'sleep'));
});

test('handle failures, cancellation, missing artifacts and malformed replies separately', async () => {
  for (const state of ['failed', 'cancelled']) {
    const f = fixture([{ state }]);
    assert.equal((await f.run()).state, state);
    assert.equal(f.calls.length, 2);
  }
  for (const value of [
    null,
    { state: 'unknown' },
    { state: 'succeeded', key: 'bad', files: 0 },
    { state: 'succeeded', files: 3 },
  ]) {
    assert.equal((await fixture([value]).run()).state, 'invalid_status');
  }
  const absent = fixture([{ state: 'succeeded', key: 'a', files: 1 }]);
  absent.job.verify = async () => false;
  assert.equal((await absent.run()).state, 'unverified');
  const unavailable = fixture([]);
  unavailable.job.status = async () => {
    throw Error('service unavailable');
  };
  await assert.rejects(unavailable.run(), /service unavailable/);
});

test('invalid observation plans never contact the job provider', async () => {
  for (const patch of [
    { deadline: NaN },
    { key: '' },
    { interval: 0 },
    { maxPolls: 1.5 },
    { maxPolls: 0 },
  ]) {
    const f = fixture([]);
    Object.assign(f.options, patch);
    await assert.rejects(f.run(), /plan/);
    assert.deepEqual(f.calls, []);
  }
});

test('cap waits at the remaining time and reject invalid start receipts', async () => {
  const f = fixture([{ state: 'queued' }]);
  f.options.interval = 5000;
  assert.equal((await f.run()).state, 'deadline');
  assert.deepEqual(f.calls.at(-1), ['sleep', 1500]);
  const skipped = fixture([]);
  skipped.job.start = async () => ({ id: ' ' });
  assert.equal((await skipped.run()).state, 'invalid_start');
  assert.deepEqual(skipped.calls, []);
});

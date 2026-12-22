import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../templates/cloudflare/tail-worker.ts';

const log = agent_telemetry => ({ message: [{ agent_telemetry }] });
const trace = (...entries) => ({ logs: entries.map(log) });

async function collect(events) {
  const points = [];
  await worker.tail(events, { TELEMETRY: { writeDataPoint(point) { points.push(point); } } });
  return points;
}

test('unrelated events and incomplete summaries do not create synthetic points', async () => {
  assert.deepEqual(await collect([{}, { logs: [] }, { logs: [{ message: ['info'] }] },
    trace(null, [], true, {}, { project: '' }, { project: 1 })]), []);
});

test('first valid summary per trace retains ordered columns and excludes extra data', async () => {
  const summary = {
    project: 'shop.example', skill: 'support', agent: 'qa', run_id: 'run_1', phase: 'start',
    trace_id: 'a1', model_route: 'vendor/model:v1', duration_ms: 1.5, cost: 0.001,
    result: 'ok', rollback_id: 'v-2', headers: { cookie: 'private' }, prompt: 'private',
  };
  assert.deepEqual(await collect([trace({ project: [] }, summary, { project: 'another' })]), [{
    blobs: ['shop.example', 'support', 'qa', 'run_1', 'start', 'a1', 'vendor/model:v1', 'ok', 'v-2'],
    doubles: [1.5, 0.001], indexes: ['shop.example'],
  }]);
});

test('malformed envelopes are isolated and a 96-byte project can still be indexed', async () => {
  const project = 'p'.repeat(96);
  const events = [null, { logs: {} }, { logs: [null, { message: { 0: log({ project }).message[0] } }] },
    trace({ project: project + 'x' }, { project: 'é'.repeat(96) }), trace({ project })];
  assert.deepEqual(await collect(events), [{
    blobs: [project, '', '', '', '', '', '', '', ''], doubles: [0, 0], indexes: [project],
  }]);
});

test('reject malformed labels and metrics without coercion', async () => {
  const invalid = [];
  for (const key of ['skill', 'agent', 'run_id', 'phase', 'trace_id', 'model_route', 'result', 'rollback_id']) {
    for (const value of [{}, [], null, 1, 'Bearer private', 'prompt\ntext', 'x'.repeat(97)]) {
      invalid.push(trace({ project: 'shop', [key]: value }));
    }
  }
  for (const key of ['cost', 'duration_ms']) {
    for (const value of ['1', false, null, [], -1, NaN, Infinity]) {
      invalid.push(trace({ project: 'shop', [key]: value }));
    }
  }
  assert.deepEqual(await collect(invalid), []);
});

test('only valid points use the per-invocation allowance', async () => {
  const events = Array.from({ length: 251 }, (_, i) => trace({ project: 'p' + i }));
  const points = await collect([{}, ...events]);
  assert.equal(points.length, 250);
  assert.deepEqual(points.at(-1).indexes, ['p249']);
});

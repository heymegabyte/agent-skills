import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const doc = readFileSync(
  new URL('../13-observability-and-growth/sentry-alert-rules.md', import.meta.url),
  'utf8',
);
const snippet = doc.split('```js\n')[1]?.split('\n```')[0];
assert.ok(snippet, 'Missing monitor and routing example');
const { metric, verifyRoute } = await import('data:text/javascript,' + encodeURIComponent(snippet));

test('error spike counts five-minute windows one hour apart', () => {
  const spike = metric('spike');
  assert.deepEqual(spike.config, { detectionType: 'percent', comparisonDelta: 3600 });
  const [source] = spike.dataSources;
  assert.equal(source.timeWindow, 300);
  assert.equal(source.aggregate, 'count()');
  assert.deepEqual(source.eventTypes, ['error']);
  assert.deepEqual(
    spike.conditionGroup.conditions.map((x) => x.comparison),
    [500, 500],
  );
});

test('latency requires a scoped span query and separate recovery threshold', () => {
  for (const query of [undefined, '  ', 123]) assert.throws(() => metric('latency', query));
  assert.throws(() => metric('other'));
  const latency = metric('latency', 'span.op:http.server');
  const [source] = latency.dataSources;
  assert.equal(source.timeWindow, 600);
  assert.equal(source.aggregate, 'p95(span.duration)');
  assert.equal(source.query, 'span.op:http.server');
  assert.deepEqual(latency.conditionGroup.conditions, [
    { type: 'gt', comparison: 500, conditionResult: 50 },
    { type: 'lte', comparison: 300, conditionResult: 0 },
  ]);
});

const target = {
  org: '1',
  project: '2',
  monitor: '3',
  alert: '4',
  integration: '5',
  channel: 'C123',
};
const monitor = { id: '3', projectId: '2', enabled: true, workflowIds: ['4'] };
const slack = {
  type: 'slack',
  status: 'active',
  integrationId: '5',
  config: { targetType: 'specific', targetIdentifier: 'C123' },
};
const alert = {
  id: '4',
  organizationId: '1',
  enabled: true,
  environment: 'production',
  detectorIds: ['3'],
  triggers: { actions: [] },
  actionFilters: [{ actions: [slack] }],
};

test('read back the exact pair without changes, including on repeated checks', async () => {
  const calls = [];
  const read = async (path) => {
    calls.push(path);
    return Response.json(path.includes('detectors') ? monitor : alert);
  };
  for (let i = 0; i < 2; i++) assert.equal(await verifyRoute(target, read), true);
  assert.deepEqual(calls, [
    '/api/0/organizations/1/detectors/3/',
    '/api/0/organizations/1/workflows/4/',
    '/api/0/organizations/1/detectors/3/',
    '/api/0/organizations/1/workflows/4/',
  ]);
});

test('wrong ownership, stale links, disabled routes and extra destinations fail', async () => {
  const read = (m, a) => async (path) => Response.json(path.includes('detectors') ? m : a);
  for (const patch of [{ id: '8' }, { projectId: '9' }, { workflowIds: [] }, { enabled: false }]) {
    await assert.rejects(verifyRoute(target, read({ ...monitor, ...patch }, alert)));
  }
  for (const patch of [
    { organizationId: '2' },
    { detectorIds: ['3', '7'] },
    { environment: null },
    { enabled: false },
    { triggers: { actions: [slack] } },
    { actionFilters: [] },
    { actionFilters: [{ actions: [slack, slack] }] },
    { actionFilters: [{ actions: [{ ...slack, status: 'disabled' }] }] },
  ])
    await assert.rejects(verifyRoute(target, read(monitor, { ...alert, ...patch })));
  for (const patch of [
    { integration: '9' },
    { channel: 'C456' },
    { channel: '' },
    { monitor: '../' },
  ]) {
    await assert.rejects(verifyRoute({ ...target, ...patch }, read(monitor, alert)));
  }
});

test('failed or unreadable requests cannot pass', async () => {
  for (const res of [new Response('', { status: 429 }), new Response('bad json')]) {
    await assert.rejects(verifyRoute(target, async () => res));
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { analyticsDoctorProbes, boundedDriftProbe, existingDoctorProbes, fixtureProbes, runEstateDoctor } from '../bin/control-plane-doctor.ts';

const now = '2026-11-22T10:00:00Z';
test('all composable probe fixtures produce deterministic PASS snapshot', async () => {
  const first = await runEstateDoctor(fixtureProbes(now), now);
  const second = await runEstateDoctor(fixtureProbes(now), now);
  assert.equal(first.status, 'PASS');
  assert.equal(first.integrityDigest, second.integrityDigest);
  assert.equal(first.results.length, 9);
});

test('freshness and unavailable probes never become PASS', async () => {
  const report = await runEstateDoctor({ stale: () => ({ id: 'stale', status: 'PASS', observedAt: '2026-11-22T09:00:00Z', summary: 'was healthy' }), missing: () => { throw new Error('offline'); } }, now, 1000);
  assert.equal(report.status, 'UNVERIFIED');
  assert.deepEqual(report.results.map((r) => r.status), ['UNVERIFIED', 'UNVERIFIED']);
});

test('findings deduplicate and retain sanitized evidence', async () => {
  const report = await runEstateDoctor({ a: () => ({ id: 'a', status: 'FAIL', observedAt: now, summary: 'plugin doctor failed', evidenceRef: 'exit:1', findingKey: 'plugin:x' }), b: () => ({ id: 'b', status: 'FAIL', observedAt: now, summary: 'same', findingKey: 'plugin:x' }) }, now);
  assert.equal(report.results.length, 1);
  assert.equal(report.results[0]!.evidenceRef, 'exit:1');
  assert.equal(report.correctiveIssuePlan.length, 1);
});

test('existing focused doctors are composed without command rewriting', () => {
  assert.deepEqual(Object.keys(existingDoctorProbes(now)).sort(), ['bounded-instruction-drift', 'plugin-doctor', 'portfolio-health', 'skills-doctor']);
});

test('analytics destinations compose into doctor and absent credentials remain UNVERIFIED', async () => {
  const report = await runEstateDoctor(analyticsDoctorProbes(now, {}), now);
  assert.equal(report.status, 'UNVERIFIED');
  assert.equal(report.results.length, 5);
  assert.equal(JSON.stringify(report).includes('changeme'), false);
});

test('bounded drift probe preserves UNVERIFIED installed state without claiming PASS', async () => {
  const report = await runEstateDoctor({ drift: boundedDriftProbe(now) }, now);
  assert.equal(report.status, 'UNVERIFIED');
  assert.equal(report.results[0].evidenceRef, 'drift:unverified');
});

test('empty, skipped and malformed observations never certify readiness', async () => {
  const pass = { id: 'x', status: 'PASS' as const, observedAt: now, summary: 'healthy' };
  assert.equal((await runEstateDoctor({}, now)).status, 'UNVERIFIED');
  assert.equal((await runEstateDoctor({ x: () => ({ ...pass, status: 'SKIP' }) }, now)).status, 'SKIP');
  for (const patch of [{ status: 'unknown' }, { summary: '' }, { observedAt: 'not-a-date' },
    { observedAt: '2026-02-30T00:00:00Z' }, { observedAt: '2090-01-01T00:00:00Z' }]) {
    assert.equal((await runEstateDoctor({ x: () => ({ ...pass, ...patch } as typeof pass) }, now)).status, 'UNVERIFIED');
  }
  await assert.rejects(runEstateDoctor({}, 'bad'));
  for (const limit of [-1, NaN, Infinity]) await assert.rejects(runEstateDoctor({}, now, limit));
});

test('a passing duplicate cannot hide an adverse finding in either order', async () => {
  const common = { id: 'x', observedAt: now, findingKey: 'shared', summary: 'probe' };
  const pass = () => ({ ...common, status: 'PASS' as const, evidenceRef: 'observed' });
  for (const status of ['FAIL', 'BLOCKED', 'UNVERIFIED'] as const) {
    const adverse = () => ({ ...common, status });
    for (const probes of [{ a: pass, b: adverse }, { a: adverse, b: pass }]) {
      assert.equal((await runEstateDoctor(probes, now)).status, status);
    }
  }
});

test('telemetry forbids control injection, private material and identity overrides', async () => {
  const { serializeTelemetry, flattenEnvelope } = await import('../bin/control-plane-contracts.ts');
  for (const value of ['-----BEGIN PRIVATE KEY-----', 'api_key=example', 'a\r\nb', 'password: sample']) {
    assert.deepEqual(serializeTelemetry({ model: value, durationMs: Infinity }), { model: '[REDACTED]' });
  }
  const identity = { companyId: 'c', projectId: 'p', issueId: 'i', runId: 'r', correlationId: 'id',
    agentId: 'a', provider: 'provider', model: 'model', environment: 'test', schemaVersion: 'bad', status: 'PASS' };
  const flat = flattenEnvelope({ schemaVersion: '1.0.0', identity, startedAt: now,
    authority: { decision: 'deny', reasonCode: 'test', policyIds: [] } });
  assert.equal(flat.schemaVersion, '1.0.0');
  assert.equal(flat.status, undefined);
  assert.equal(flat.decision, 'deny');
});

test('portfolio doctor interprets the local report without exposing worker output', async t => {
  const { mkdtempSync, mkdirSync, rmSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const root = mkdtempSync(join(tmpdir(), 'portfolio-doctor-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'control-plane'));
  const script = join(root, 'control-plane/portfolio-health.py');
  const runner = { service: 'agent-runner-01.service', state: 'active' };
  const healthy = { schema: 1, derived: true, gateway: 'healthy', runners: [runner], detail: 'private-marker' };
  const check = async (body: string, expected: string) => {
    writeFileSync(script, body);
    const probe = existingDoctorProbes(now, root)['portfolio-health']!;
    const result = await probe();
    assert.equal(result.status, expected);
    assert.doesNotMatch(JSON.stringify(result), /private-marker/);
  };
  for (const [patch, expected] of [
    [{ gateway: 'unhealthy' }, 'FAIL'],
    [{ runners: [{ ...runner, state: 'failed' }] }, 'FAIL'],
    [{ runners: [{ ...runner, state: 'inactive' }] }, 'FAIL'],
    [{ gateway: 'unknown' }, 'UNVERIFIED'],
    [{ runners: [] }, 'UNVERIFIED'],
    [{ runners: [runner, runner] }, 'UNVERIFIED'],
    [{ runners: [{ ...runner, state: 'activating' }] }, 'UNVERIFIED'],
    [{ schema: 2 }, 'UNVERIFIED'],
    [{ observedAt: '2000-01-01T00:00:00Z' }, 'UNVERIFIED'],
    [{}, 'PASS'],
  ] as const) {
    const report = JSON.stringify({ ...healthy, ...patch });
    await check([
      'import datetime, json, sys',
      'assert sys.argv[1:] == ["--json", "--local-only"]',
      "row = json.loads('" + report + "')",
      'row.setdefault("observedAt", datetime.datetime.now(datetime.timezone.utc).isoformat())',
      'print(json.dumps(row))',
    ].join('\n'), expected);
  }
  await check('print("private-marker")', 'UNVERIFIED');
  await check('raise SystemExit("private-marker")', 'FAIL');
});

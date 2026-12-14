import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isRecordedInstant, validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const change = 'operational-prompt-hydration-workflow';
const directory = new URL(`../openspec/changes/archive/2026-11-29-${change}/evidence/`, import.meta.url);
const ref = name => `openspec/changes/${change}/evidence/${name}`;
const bytes = name => readFileSync(new URL(name, directory));
const read = name => JSON.parse(bytes(name));
const digest = data => createHash('sha256').update(data).digest('hex');
const evaluation = read('task-10.3-evaluation.json');
const schema = read('task-10.3-evaluation.schema.json');
const review = read('task-10.3-review.json');
const relocation = read('task-10.4-findings-remediation.json');
const architecture = read('task-10.4-final-architecture-review.json');
const sources = architecture.reviewedEvidence;

function relocated(name) {
  const matches = relocation.evidenceRelocation.files.filter(file => file.path === name);
  assert.equal(matches.length, 1, name);
  return matches[0].sha256;
}

test('verify four stored receipts and report unresolved schema provenance', t => {
  for (const name of ['task-10.3-evaluation.json', 'task-10.3-review.json', 'task-9.2-installation.json', 'task-9.3-runtime-loading.json']) {
    assert.equal(digest(bytes(name)), relocated(name), name);
  }
  assert.equal(sources.propagationEvaluationDigest, 'sha256:' + relocated('task-10.3-evaluation.json'));
  const name = 'task-10.3-evaluation.schema.json';
  const actual = digest(bytes(name));
  assert.equal(actual, '4c76632dc505ec7fbf35a432d320e59d3e35aa5d0296febd67db3c7a2d119903');
  if (actual !== relocated(name)) {
    t.diagnostic(`Schema transfer unverified. Stored ${actual}, relocation claims ${relocated(name)}`);
    assert.equal(relocated(name), 'ed0932f9c2a3417f0b88d52d8fbdb1a27949bf091f167a8cf3842672a85a87e6');
  }
});

function verify(record, receipt) {
  assert.deepEqual(validateSchemaInstance(schema, record), []);
  assert.equal(record.$schema, './task-10.3-evaluation.schema.json');
  assert.equal(record.status, 'PASS_WITH_BLOCKED_EXTERNAL_EDGE');
  assert.equal(record.status, architecture.verdict);
  assert.equal(record.claimLimits.length, 4);
  assert.ok(record.claimLimits.every(limit => limit.trim()));
  const scenarios = new Map(record.scenarios.map(scenario => [scenario.id, scenario]));
  assert.equal(scenarios.size, 2);
  const propagation = scenarios.get('shared-component-propagation');
  const loading = scenarios.get('fresh-coordinator-worker-loading');
  assert.equal(propagation.status, record.status);
  assert.equal(loading.status, 'PASS');
  const sortedClasses = scenario => scenario.observations.map(item => item.classification).sort();
  assert.deepEqual(sortedClasses(propagation), ['blocked', 'controlled', 'remote']);
  assert.deepEqual(sortedClasses(loading), ['installed', 'live']);
  const observations = new Map(record.scenarios.flatMap(s => s.observations.map(o => [o.classification, o])));
  assert.deepEqual([...observations.keys()].sort(), [...record.evidenceClasses].sort());

  const remote = observations.get('remote');
  assert.equal(remote.state, 'observed');
  assert.equal(remote.evidenceRef, 'git ls-remote https://github.com/heymegabyte/theme.tools.git refs/heads/main');
  assert.equal(remote.evidenceSha256, digest(sources.themeToolsSourceCommit + '\trefs/heads/main\n'));
  assert.ok(remote.claim.includes(sources.themeToolsSourceCommit));
  const controlled = observations.get('controlled');
  assert.equal(controlled.state, 'pass');
  assert.equal(controlled.evidenceRef, 'node --test tests/theme-tools-release-chain.red.test.ts');
  for (const [key, file, expected] of [
    ['blocked', 'task-8.3-blocked-release.json', sources.releaseBlockerDigest],
    ['installed', 'task-9.2-installation.json', sources.installationReceiptDigest],
    ['live', 'task-9.3-runtime-loading.json', sources.runtimeLoadingReceiptDigest],
  ]) {
    const item = observations.get(key);
    assert.equal(item.state, key === 'blocked' ? 'blocked' : 'pass');
    assert.equal(item.evidenceRef, ref(file));
    assert.equal(item.evidenceSha256, relocated(file));
    assert.equal('sha256:' + item.evidenceSha256, expected);
  }
  const install = read('task-9.2-installation.json');
  const runtime = read('task-9.3-runtime-loading.json');
  assert.ok(observations.get('installed').claim.includes(install.source.revision));
  assert.ok(observations.get('live').claim.includes(runtime.policy.digest));
  assert.equal(record.reviewer.receiptRef, ref('task-10.3-review.json'));
  assert.equal(receipt.reviewedEvaluation, record.evaluationId);
  assert.equal(receipt.taskId, '10.3');
  assert.equal(receipt.role, 'independent-evidence-reviewer');
  assert.equal(receipt.status, 'pass');
  assert.equal(record.reviewer.status, receipt.status);
  assert.equal(receipt.evidenceStrength, 'live-subscription-cli');
  assert.equal(record.reviewer.evidenceStrength, receipt.evidenceStrength);
  assert.deepEqual(receipt.findings, []);
  assert.ok(receipt.residualBlocker.includes('@theme.tools/sdk'));
  assert.ok(receipt.rationale.includes(sources.themeToolsSourceCommit));
  const times = [install.capturedAt, runtime.capturedAt, record.evaluatedAt, receipt.reviewedAt, relocation.capturedAt];
  assert.ok(times.every(isRecordedInstant));
  assert.ok(times.every((time, i) => i === 0 || Date.parse(time) >= Date.parse(times[i - 1])));
}

test('the archived evaluation reconciles with its review', () => verify(evaluation, review));

for (const [name, mutate] of [
  ['duplicate scenario', r => { r.scenarios[1] = r.scenarios[0]; }],
  ['duplicate class', r => { r.scenarios[0].observations[1] = r.scenarios[0].observations[0]; }],
  ['missing blocker', r => { r.scenarios[0].observations.pop(); }],
  ['upgraded release', r => { r.scenarios[0].status = 'PASS'; }],
  ['misclassified state', r => { r.scenarios[0].observations[2].state = 'pass'; }],
  ['substituted receipt', r => { r.scenarios[1].observations[0].evidenceRef = r.scenarios[1].observations[1].evidenceRef; }],
  ['changed remote hash', r => { r.scenarios[0].observations[0].evidenceSha256 = 'a'.repeat(64); }],
  ['changed installation hash', r => { r.scenarios[1].observations[0].evidenceSha256 = 'b'.repeat(64); }],
  ['lost claim limit', r => { r.claimLimits.shift(); }],
  ['wrong review', (_, v) => { v.reviewedEvaluation = 'other'; }],
  ['premature review', (_, v) => { v.reviewedAt = '2020-01-01T00:00:00Z'; }],
  ['mismatched verdict', (_, v) => { v.status = 'fail'; }],
  ['pending reviewer', r => { r.reviewer.evidenceStrength = 'pending'; }],
  ['unrecorded blocker', (_, v) => { v.residualBlocker = ''; }],
]) {
  test('schema permits but semantic review rejects ' + name, () => {
    const [record, receipt] = structuredClone([evaluation, review]);
    mutate(record, receipt);
    assert.deepEqual(validateSchemaInstance(schema, record), []);
    assert.throws(() => verify(record, receipt), assert.AssertionError);
  });
}

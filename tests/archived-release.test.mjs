import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isRecordedInstant, validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const archive = 'openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow';
const consumer = 'fixtures/theme-tools-release/nexus-consumer';
const read = path => readFileSync(new URL('../' + path, import.meta.url));
const json = path => JSON.parse(read(path).toString('utf8'));
const receipt = name => json(archive + '/evidence/task-8.3-' + name + '.json');
const schema = json('schemas/theme-tools-release-receipt.schema.json');
const history = {
  attempt: receipt('final-authority-safe-attempt'),
  blocked: receipt('blocked-release'),
  published: receipt('current-release-blocker'),
};
const { records } = json(archive + '/delivery-trace.json');
const release = records.find(r => r.task.id === 'TASK-8.3');
const adoption = records.find(r => r.task.id === 'TASK-8.4');
const manifest = json(consumer + '/package.json');
const lockBytes = read(consumer + '/package-lock.json');

function verify({ attempt, blocked, published }, bytes = lockBytes) {
  assert.deepEqual(validateSchemaInstance(schema, blocked), []);
  const times = [attempt.capturedAt, blocked.observedAt, published.observedAt];
  assert.ok(times.every(isRecordedInstant), 'capture time');
  const [first, second, last] = times.map(Date.parse);
  assert.ok(first < second && second < last, 'receipt chronology');
  assert.equal(attempt.result, 'BLOCKED');
  assert.equal(attempt.safety.packagePublished, false);
  assert.equal(attempt.safety.consumerChanged, false);
  const prior = attempt.registryObservation;
  const observed = blocked.registryObservation;
  assert.equal(prior.readRegistry, observed.authoritativeRegistry);
  assert.equal(prior.observedVersion, observed.observedVersion);
  assert.equal(prior.observedIntegrity, observed.integrity, 'previous integrity');
  assert.equal(prior.expectedVersionPublished, false);
  assert.equal(prior.expectedNextVersion, blocked.package.expectedNextVersion);
  assert.equal(attempt.themeTools.sdkChangeset, blocked.package.changesetPath);
  assert.equal(attempt.themeTools.sdkManifestVersion, blocked.package.sourceVersion);
  assert.equal(attempt.approvedReleaseProcess.workflow, blocked.releaseWorkflow.path);
  assert.equal(blocked.releaseWorkflow.path, '.github/workflows/' + published.rehearsal.workflow);

  const { hostedQualification: hosted, originalSourceQualification: original } = attempt;
  assert.equal(hosted.sourceRevision, attempt.themeTools.reviewedRevision);
  assert.equal(original.sourceRevision, attempt.themeTools.originalFeatureSourceCommit);
  assert.equal(new Set(blocked.qualificationRuns.map(r => r.sourceCommit)).size, 1, 'qualification revision');
  const runs = [...blocked.qualificationRuns, original,
    { runId: hosted.latestRunId, jobId: hosted.latestJobId, url: hosted.url }];
  for (const run of runs) {
    assert.equal(run.url, blocked.package.sourceRepository + '/actions/runs/' + run.runId, 'run URL');
  }
  runs.push(published.rehearsal);
  for (const field of ['runId', 'jobId']) {
    assert.equal(new Set(runs.map(r => r[field])).size, runs.length, 'duplicate ' + field);
  }
  assert.equal(published.rehearsal.dryRun, true, 'rehearsal only');
  assert.equal(published.rehearsal.conclusion, 'failure');
  assert.equal(published.rehearsal.stepsStarted, 0);

  const { delivery, integration } = release;
  assert.equal(published.sourceRevision, integration.integratedCommit);
  assert.equal(published.observedAt, integration.remote.observedAt);
  assert.equal(published.status, 'published');
  assert.equal(published.publicationStatus, delivery.release.status);
  assert.equal(published.package, delivery.release.package);
  assert.equal(published.sourceVersion, delivery.release.version);
  assert.equal(published.archiveDigest, delivery.release.artifactDigest, 'archive identity');
  assert.match(published.hostedReadBack.receiptSha256, /^[0-9a-f]{64}$/);
  assert.equal(attempt.approvedReleaseProcess.workflowScope, published.hostedReadBack.archiveCount + '-packages');
  assert.deepEqual(delivery.consumers, [{ ...published.consumer, id: 'CONSUMER:TASK-8.3' }], 'consumer record');
  assert.equal(published.consumer.integratedCommit, adoption.integration.integratedCommit);
  assert.equal(published.consumer.lockfilePath, consumer + '/package-lock.json');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), published.consumerLockSha256, 'lock digest');
  const { packages } = JSON.parse(bytes.toString('utf8'));
  const name = published.package;
  const version = published.consumer.resolvedVersion;
  assert.equal(manifest.dependencies[name], version);
  assert.equal(packages[''].dependencies[name], version);
  const sdk = packages['node_modules/' + name];
  assert.equal(sdk.version, version);
  assert.equal(sdk.resolved, observed.authoritativeRegistry + name + '/-/sdk-' + version + '.tgz', 'registry path');
  assert.notEqual(sdk.integrity, observed.integrity);
}

test('qualification identities must agree even when schema validation passes', () => {
  const copy = structuredClone(history);
  copy.blocked.qualificationRuns[0].url = copy.blocked.qualificationRuns[1].url;
  assert.deepEqual(validateSchemaInstance(schema, copy.blocked), []);
  assert.throws(() => verify(copy), /run URL/);
});

test('historical SDK receipts match the trace, consumer manifest and raw lockfile', () => verify(history));

for (const [label, mutate] of [
  ['receipt chronology', h => { h.attempt.capturedAt = h.published.observedAt; }],
  ['previous integrity', h => { h.attempt.registryObservation.observedIntegrity = 'wrong'; }],
  ['duplicate jobId', h => { h.published.rehearsal.jobId = h.blocked.qualificationRuns[0].jobId; }],
  ['qualification revision', h => { h.blocked.qualificationRuns[0].sourceCommit = h.published.sourceRevision; }],
  ['rehearsal only', h => { h.published.rehearsal.dryRun = false; }],
  ['archive identity', h => { h.published.archiveDigest = 'sha256:' + 'a'.repeat(64); }],
  ['consumer record', h => { h.published.consumer.integratedCommit = h.published.sourceRevision; }],
]) test('reject inconsistent ' + label, () => {
  const copy = structuredClone(history);
  mutate(copy);
  assert.throws(() => verify(copy), new RegExp(label));
});

test('reject changed lock bytes and a rehashed resolution from another registry', () => {
  assert.throws(() => verify(history, Buffer.concat([lockBytes, Buffer.from(' ')])), /lock digest/);
  const copy = structuredClone(history);
  const lock = JSON.parse(lockBytes.toString('utf8'));
  lock.packages['node_modules/@theme.tools/sdk'].resolved = 'https://example.invalid/sdk.tgz';
  const bytes = Buffer.from(JSON.stringify(lock));
  copy.published.consumerLockSha256 = createHash('sha256').update(bytes).digest('hex');
  assert.throws(() => verify(copy, bytes), /registry path/);
});

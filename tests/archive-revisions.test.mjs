import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  audit,
  checkCandidate,
  checkReview,
  checkRequirements,
  loadCandidate,
  loadRecords,
} from '../openspec/changes/verify-archive-revisions/verify.mjs';

test('a self-consistent review cannot promote the blocked release or reorder receipt identities', () => {
  const records = loadRecords();
  checkReview(records);
  for (const mutate of [
    ({ final }) => {
      final.blockedExternalEdge.releaseClaimed = true;
    },
    ({ final }) => {
      final.blockedExternalEdge.consumerAdoptionClaimed = true;
    },
    ({ final }) => {
      final.reviewedEvidence.hostedCi.runId++;
    },
    ({ final }) => {
      final.deliveryTraceAssessment.pendingTaskIds[0] = '8.2';
    },
    ({ final }) => {
      final.reviewer.signatureInput += '|other';
    },
    ({ repair }) => {
      repair.evidenceRelocation.files[0] = repair.evidenceRelocation.files[1];
    },
    ({ repair }) => {
      repair.correctivePatch.test.path = '../elsewhere';
    },
    ({ repair }) => {
      repair.verification[0].status = 'FAIL';
    },
    ({ repair }) => {
      repair.credentialsIncluded = true;
    },
  ]) {
    const altered = structuredClone(records);
    mutate(altered);
    assert.throws(() => checkReview(altered), assert.AssertionError);
  }
});

test('the archived comparison accounts for known discrepancies without claiming closure', (t) => {
  let report;
  try {
    report = audit();
    const { ledger, tasks, final } = loadCandidate();
    for (const mutate of [
      (rows) => {
        rows[0].task.id = rows[1].task.id;
      },
      (rows) => {
        rows[0].integration.remote.observedSha = '0'.repeat(40);
      },
      (rows) => {
        rows[0].integration.remote.repository = 'https://example.org/other.git';
      },
      (rows) => {
        rows[0].integration.testedTree = '0'.repeat(40);
      },
      (rows) => {
        rows[0].verification.status = 'unverified';
      },
      (rows) => {
        rows.find((r) => r.task.id === 'TASK-8.2').integration.remote.ciStatus = 'pass';
      },
    ]) {
      const changed = structuredClone(ledger);
      mutate(changed.records);
      assert.throws(() => checkCandidate(changed, tasks, final), assert.AssertionError);
    }
  } catch (error) {
    if (error.code !== 'MISSING_HISTORY' || process.env.REQUIRE_ARCHIVE_HISTORY === '1')
      throw error;
    return t.skip('Historical commits unavailable locally');
  }
  assert.deepEqual(
    report.conflicts.map((c) => c.name),
    ['schema', 'remediation', 'deliveryTrace'],
  );
  assert.deepEqual(
    report.conflicts.map((c) => c.observed),
    [
      'sha256:4c76632dc505ec7fbf35a432d320e59d3e35aa5d0296febd67db3c7a2d119903',
      'sha256:eb8f03a6dec300b4bb8d679eea0292895e2c70abd7a52dbc5cc5375c15d408d6',
      'sha256:69ce987ddb9d96a53cd500bf4458a6c60f0b6a4f2d920733b52a0dbe77fcd46e',
    ],
  );
  assert.equal(
    report.candidateDigest,
    'sha256:c93e09f81da9fc4f071f981de30a055858d96bdd84c16aa6fcc2cc55aaa1aefc',
  );
  assert.equal(report.complete, false);
  assert.equal(report.matchedRelocations, 5);
  assert.equal(report.correctiveFiles, 4);
  assert.equal(report.integrated, 49);
  assert.equal(report.ciPassed, 48);
  assert.equal(report.pending, 7);
  assert.deepEqual(report.specSync, { initial: 6, restored: 2, requirements: 28 });
});

test('a matching heading cannot hide a rewritten or duplicated requirement', () => {
  const block = '### Requirement: A\noriginal\n#### Scenario: Check\n- **THEN** verify';
  const delta = '## ADDED Requirements\n' + block;
  assert.equal(checkRequirements(delta, '## Requirements\n\n' + block), 1);
  for (const changed of [
    block.replace('original', 'other'),
    block + '\n' + block,
    block.replace('verify', 'skip'),
  ]) {
    assert.throws(
      () => checkRequirements(delta, '## Requirements\n' + changed),
      assert.AssertionError,
    );
  }
});

test('standalone verifier fails closed when historical commits are missing', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'archive-history-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  execFileSync('git', ['init', '--quiet', '--bare', dir], { env });
  const script = fileURLToPath(
    new URL('../openspec/changes/verify-archive-revisions/verify.mjs', import.meta.url),
  );
  const result = spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...env, GIT_DIR: dir },
  });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Missing historical revision [a-f0-9]{40}/);
  assert.equal(result.stdout, '');
});

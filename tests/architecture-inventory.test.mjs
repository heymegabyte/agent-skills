import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const root = join(import.meta.dirname, '..');
const change = 'operational-prompt-hydration-workflow';
const archive = join(root, 'openspec/changes/archive', '2026-11-29-' + change);
const read = path => readFileSync(join(archive, path), 'utf8');
const evidence = name => JSON.parse(read('evidence/task-' + name + '.json'));
const baseline = JSON.parse(read('baseline-inventory.json'));
const matrix = evidence('9.4-capability-matrix');
const review = evidence('10.4-architecture-verification-codex');
const installation = evidence('9.2-installation');
const runtime = evidence('9.3-runtime-loading');
const final = evidence('10.4-final-architecture-review');
const digest = bytes => 'sha256:' + createHash('sha256').update(bytes).digest('hex');

test('inventory counts and six profile outcomes describe different scopes', t => {
  checkInventory(baseline);
  checkMatrix(matrix);
  t.diagnostic('theme.tools reports 852 dirty paths but listed buckets sum to 856. Original status listing unavailable.');
});

test('architecture review preserves all requirement and pending task identities', t => {
  checkReview(review);
  t.diagnostic('The pending rereview is timestamped after the nominal final pass. Review order remains unresolved.');
});

test('reject count-preserving changes and unsupported capability upgrades', () => {
  for (const mutate of [
    d => { d.repositories[0].dirty.total++; },
    d => { d.primitives[1] = d.primitives[0]; },
    d => { d.instructionTargets[2].name = 'Codex'; },
  ]) {
    const altered = structuredClone(baseline);
    mutate(altered);
    assert.throws(() => checkInventory(altered), assert.AssertionError);
  }
  for (const mutate of [
    d => { d.targets[2].installedPresence.status = 'present'; },
    d => { d.targets[0].liveProviderExecution.status = 'passed'; d.summary.liveExecutionsObserved++; },
    d => { d.targets[3].authenticatedAvailability.status = 'available'; d.summary.authenticatedAvailable++; },
    d => { d.targets[4].id = 'openclaw'; },
    d => { d.probePolicy.liveTurnsRequested = true; },
  ]) {
    const altered = structuredClone(matrix);
    mutate(altered);
    assert.throws(() => checkMatrix(altered), assert.AssertionError);
  }
});

test('recomputed checksums cannot promote an unresolved review', () => {
  for (const mutate of [
    r => { r.requirementReviews[2].requirement = 'Different requirement'; },
    r => { r.requirementReviews[7].status = 'PASS'; },
    r => { r.requirementReviews[11].status = 'FAIL'; },
    r => { r.traceReview.pendingTaskIds[0] = 'TASK-8.2'; },
    r => { r.taskReview.reviewedTaskIds[0] = '99.1'; },
    r => { r.traceReview.packagePublicationObserved = true; },
    r => { r.verdict = final.verdict; },
    r => { r.reviewedAt = '2026-11-25T07:30:00Z'; },
  ]) {
    const altered = structuredClone(review);
    mutate(altered);
    altered.signature.payloadDigest = payloadDigest(altered);
    assert.throws(() => checkReview(altered), assert.AssertionError);
  }
});

function checkInventory(data) {
  assert.deepEqual(validateSchemaInstance(JSON.parse(read('baseline-inventory.schema.json')), data), []);
  assert.deepEqual(data.repositories.map(row => row.name), ['agent-skills', 'theme.tools', 'install.doctor']);
  const mismatches = [];
  for (const repo of data.repositories) {
    const { total, ...buckets } = repo.dirty;
    const sum = Object.values(buckets).reduce((n, value) => n + value, 0);
    if (sum !== total) mismatches.push({ repository: repo.name, sum, total });
    assert.equal(repo.head === repo.remoteMain, repo.ahead === 0 && repo.behind === 0);
  }
  assert.deepEqual(mismatches, [{ repository: 'theme.tools', sum: 856, total: 852 }]);
  assert.equal(data.repositories[0].head, review.sources.editableAgentSkillsHead);
  assert.notEqual(data.installedSource.head, data.repositories[0].head);
  assert.notEqual(data.installedSource.head, matrix.installedSource.revision);
  const targets = data.instructionTargets;
  assert.deepEqual(targets.map(row => row.name.toLowerCase()).sort(), matrix.targets.map(row => row.id).sort());
  assert.equal(new Set(targets.filter(row => row.present).map(row => row.digest)).size, 4);
  assert.deepEqual(targets.filter(row => !row.present).map(row => row.name), ['OpenClaw', 'Paperclip']);
  assert.equal(new Set(data.primitives.map(row => row.path)).size, 10);
  assert.deepEqual(data.providerCapabilities.filter(row => row.available).map(row => row.name),
    ['Codex subscription CLI', 'Claude subscription CLI', 'OpenCode']);
}

function checkMatrix(data) {
  assert.deepEqual(data.probePolicy, {
    readOnly: true, secretsExposed: false, credentialsMutated: false, liveTurnsRequested: false,
  });
  const rev = data.installedSource.revision;
  assert.equal(rev, installation.source.revision);
  assert.equal(rev, runtime.source.selectedRevision);
  assert.equal(rev, final.installedAndLiveAssessment.explicitCleanInstalledRevision);
  assert.notEqual(rev, evidence('10.4-product-completeness-review').evidenceSnapshot.installedRevision);
  assert.deepEqual(data.targets.map(t => [
    t.id, t.installedPresence.status, t.nativePromptHook.status, t.explicitWrapper.status,
    t.authenticatedAvailability.status, t.liveProviderExecution.status,
  ]), [
    ['codex', 'present', 'not-supported', 'passed', 'available', 'not-run'],
    ['claude', 'present', 'passed', 'passed', 'available', 'not-run'],
    ['gemini', 'partial', 'not-supported', 'passed', 'unavailable', 'unavailable'],
    ['opencode', 'present', 'not-supported', 'passed', 'partial', 'blocked'],
    ['paperclip', 'present', 'not-supported', 'passed', 'unverified', 'not-run'],
    ['openclaw', 'present', 'not-supported', 'passed', 'unverified', 'not-run'],
  ]);
  const count = (field, status) => data.targets.filter(t => t[field].status === status).length;
  assert.deepEqual(data.summary, {
    installedProfiles: count('installedPresence', 'present') + count('installedPresence', 'partial'),
    authenticatedAvailable: count('authenticatedAvailability', 'available'),
    controlledWrappersPassed: count('explicitWrapper', 'passed'),
    nativeHooks: count('nativePromptHook', 'passed'),
    liveExecutionsObserved: count('liveProviderExecution', 'passed'),
  });
  for (const t of data.targets) {
    assert.equal(t.evidenceStrength.includes('authenticated-capability'), t.authenticatedAvailability.status === 'available');
    assert.equal(t.evidenceStrength.includes('native-hook-fixture'), t.nativePromptHook.status === 'passed');
    assert.ok(t.blockers.length > 0);
  }
}

// This receipt uses integer counts, ASCII property names and compact sorted JSON.
function payloadDigest({ signature, ...payload }) {
  const sorted = value => {
    if (Array.isArray(value)) return value.map(sorted);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])]));
    }
    return value;
  };
  return digest(JSON.stringify(sorted(payload)));
}

function checkReview(data) {
  assert.equal(data.signature.payloadDigest, payloadDigest(data));
  assert.equal(data.signature.reviewerIdentity, data.reviewer.identity);
  assert.equal(data.verdict, 'FAIL_PENDING_INDEPENDENT_REREVIEW');
  assert.equal(final.verdict, 'PASS_WITH_BLOCKED_EXTERNAL_EDGE');
  assert.equal(final.archiveReady, false);
  assert.ok(Date.parse(data.reviewedAt) > Date.parse(final.reviewer.reviewedAt));
  const { sources, taskReview: tasks, traceReview: trace } = data;
  const expected = final.reviewedEvidence;
  assert.equal(sources.hostedCiRunId, expected.hostedCi.runId);
  assert.equal(sources.hostedCiHeadSha, sources.integratedAgentSkillsMain);
  assert.equal(sources.hostedCiHeadSha, expected.hostedCi.headSha);
  assert.equal(sources.hostedCiConclusion.toLowerCase(), expected.hostedCi.conclusion);
  assert.equal(sources.deliveryTraceDigest, expected.deliveryTraceDigest);
  assert.equal(sources.tasksDigest, expected.tasksDigest);
  const titles = readdirSync(join(archive, 'specs')).sort().flatMap(domain =>
    [...read('specs/' + domain + '/spec.md').matchAll(/^### Requirement: (.+)$/gm)].map(match => match[1]));
  assert.equal(titles.length, 28);
  assert.equal(trace.uniqueRequirementCount, titles.length);
  assert.deepEqual(data.requirementReviews.map(row => [row.id, row.requirement]),
    titles.map((title, i) => ['REQ-OPH-' + String(i + 1).padStart(2, '0'), title]));
  const exceptions = Object.fromEntries(data.requirementReviews.filter(row => /FAIL|BLOCKED|PENDING/.test(row.status))
    .map(row => [row.id, row.status]));
  assert.deepEqual(exceptions, {
    'REQ-OPH-03': 'FAIL_STALE_TRACE_RECONCILIATION',
    'REQ-OPH-08': 'PASS_SCHEMA_FAIL_STALE_STATE',
    'REQ-OPH-12': 'BLOCKED_EXACT_8_3_EDGE',
    'REQ-OPH-13': 'PASS_OBSERVED_BUT_TRACE_PENDING',
    'REQ-OPH-16': 'BLOCKED_EXACT_8_3_EDGE',
    'REQ-OPH-27': 'PASS_COVERAGE_FAIL_STALE_STATE',
  });
  const ids = [...read('tasks.md').matchAll(/^- \[[ x]\] (\d+\.\d+) /gm)].map(match => match[1]);
  assert.deepEqual(tasks.reviewedTaskIds, ids);
  assert.equal(tasks.total, ids.length);
  assert.equal(tasks.total, trace.recordCount);
  const pending = [...tasks.legitimatelyBlockedExternal, ...tasks.waitingOnBlockedExternalDependency,
    ...tasks.reviewFailed, ...tasks.pendingAfterReview];
  assert.deepEqual(pending, final.deliveryTraceAssessment.pendingTaskIds);
  assert.deepEqual(trace.pendingTaskIds, pending.map(id => 'TASK-' + id));
  assert.equal(trace.integrationRecordsStillPending, pending.length);
  assert.equal(tasks.open, pending.length);
  assert.equal(tasks.checked + tasks.open, tasks.total);
  assert.deepEqual(data.findings.map(row => row.id), ['AV-005']);
  assert.deepEqual(data.resolvedFindings.map(row => row.id), ['AV-001', 'AV-002', 'AV-003', 'AV-004', 'AV-006', 'AV-007']);
  for (const key of ['packagePublicationObserved', 'consumerAdoptionObserved', 'productionBehaviorObserved',
    'checkboxesAcceptedAsCompletionEvidence']) assert.equal(trace[key], false, key);
}

test('original archived bytes are preserved independently of semantic checks', () => {
  for (const [file, expected] of [
    ['baseline-inventory.json', '5aef9b7117c10c3acfcb285520df65753d83077c945b17c27782ea1c9e6a9ae5'],
    ['evidence/task-9.4-capability-matrix.json', 'b49d2245340aab17b73d8ffba2316ec5e36c957c3f079648834eb2b93a51a106'],
    ['evidence/task-10.4-architecture-verification-codex.json', 'cd7eaf762157b9c34316cb0c81618e147088f101adce3016efa3b789183d2d9c'],
  ]) assert.equal(digest(readFileSync(join(archive, file))), 'sha256:' + expected, file);
});

test('compare installed manifests and reviewed inputs against local Git objects', t => {
  const git = (...args) => execFileSync('git', ['--no-replace-objects', ...args], {
    cwd: root, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const { sources } = review;
  const installed = matrix.installedSource.revision;
  const main = sources.integratedAgentSkillsMain;
  const candidate = '04490ce5d118939a051b0c6fb51c786bec96c2f9';
  for (const rev of [installed, main, candidate]) {
    try {
      git('cat-file', '-e', rev + '^{commit}');
    } catch (error) {
      if (process.env.REQUIRE_ARCHIVE_HISTORY === '1') throw error;
      return t.skip('Historical commit unavailable locally: ' + rev);
    }
  }
  const blob = (rev, path) => git('cat-file', 'blob', rev + ':' + path);
  assert.equal(digest(blob(installed, 'hooks/hooks.json')), matrix.installedSource.hookManifestDigest);
  const manifest = blob(installed, 'config/prompt-hydration-entrypoints.json');
  assert.equal(digest(manifest), matrix.installedSource.entrypointManifestDigest);
  const hooks = JSON.parse(manifest).entrypoints.map(item => [item.harness, item.nativePromptHook]);
  const targetHooks = matrix.targets.map(t => [t.id, t.nativePromptHook.status === 'passed']);
  assert.deepEqual(hooks.sort(), [...targetHooks, ['coordinator', false], ['worker', false]].sort());
  const directory = 'openspec/changes/' + change + '/';
  const inputs = {
    tasks: 'tasks.md', design: 'design.md', proposal: 'proposal.md',
    releaseBlocker: 'evidence/task-8.3-blocked-release.json', runtimeLoading: 'evidence/task-9.3-runtime-loading.json',
    evaluation: 'evidence/task-10.3-evaluation.json', evaluationReview: 'evidence/task-10.3-review.json',
  };
  for (const [key, file] of Object.entries(inputs)) {
    assert.equal(digest(blob(main, directory + file)), sources[key + 'Digest'], file);
  }
  const pending = [...blob(main, directory + inputs.tasks).toString().matchAll(/^- \[ \] (\d+\.\d+) /gm)];
  assert.deepEqual(pending.map(m => 'TASK-' + m[1]), review.traceReview.pendingTaskIds);
  for (const [key, file] of [['deliveryTrace', 'delivery-trace.json'], ['remediation', 'evidence/task-10.4-findings-remediation.json']]) {
    const actual = digest(blob(main, directory + file));
    const claimed = sources[key + 'Digest'];
    assert.notEqual(actual, claimed);
    t.diagnostic(file + ' differs from reviewed Git bytes at ' + main + '. Stored ' + actual + ', claimed ' + claimed);
  }
  compareRecovery(blob, main, candidate, directory);
  const ledger = JSON.parse(blob(candidate, directory + 'delivery-trace.json'));
  assert.equal(ledger.sourceRevision, main);
  assert.equal(ledger.records.filter(row =>
    row.integration.status === 'integrated' && row.verification.status === 'pass').length, review.taskReview.checked);
  assert.deepEqual(ledger.records.map(row => row.task.id).sort(),
    review.taskReview.reviewedTaskIds.map(id => 'TASK-' + id).sort());
  assert.deepEqual(ledger.records.filter(row => row.integration.status === 'pending').map(row => row.task.id).sort(),
    [...review.traceReview.pendingTaskIds].sort());
});

function reconstruct(source, edits, claimed) {
  const lines = source.toString('utf8').split('\n');
  let boundary = lines.length;
  for (const [start, count, text] of [...edits].reverse()) {
    assert.ok(Number.isSafeInteger(start) && start >= 0);
    assert.ok(Number.isSafeInteger(count) && count >= 0 && start + count <= boundary);
    lines.splice(start, count, ...(text === '' ? [] : text.split('\n')));
    boundary = start;
  }
  const bytes = Buffer.from(lines.join('\n'));
  assert.equal(digest(bytes), claimed);
  return bytes;
}

test('recovery rejects an extra newline even when the JSON value is identical', () => {
  const bytes = Buffer.from('{}\n');
  assert.throws(() => reconstruct(bytes, [[0, 1, '{}\n']], digest(bytes)), assert.AssertionError);
  assert.throws(() => reconstruct(bytes, [[10, 0, '']], digest(bytes)), assert.AssertionError);
});

function compareRecovery(blob, main, candidate, directory) {
  const edits = JSON.parse(readFileSync(join(root, 'tests/fixtures/recovered-review.json'), 'utf8'));
  const schema = 'task-10.3-evaluation.schema.json';
  const repair = evidence('10.4-findings-remediation');
  const claims = [
    ['schema', 'evidence/' + schema, 'sha256:' + repair.evidenceRelocation.files.find(f => f.path === schema).sha256],
    ['remediation', 'evidence/task-10.4-findings-remediation.json', review.sources.remediationDigest],
    ['deliveryTrace', 'delivery-trace.json', review.sources.deliveryTraceDigest],
  ];
  for (const [key, file, claimed] of claims) {
    const original = blob(candidate, directory + file);
    const integrated = blob(main, directory + file);
    const trace = key === 'deliveryTrace';
    const source = trace ? JSON.stringify(JSON.parse(original), null, 2) + '\n' : original;
    const bytes = reconstruct(source, edits[key], claimed);
    if (process.env.REVIEW_INPUT_DIR) {
      assert.ok(bytes.equals(readFileSync(join(process.env.REVIEW_INPUT_DIR, file))), file);
    }
    assert.notEqual(digest(integrated), claimed);
    assert.notEqual(digest(original), claimed);
    if (trace) {
      checkTraceChanges(JSON.parse(bytes), JSON.parse(original));
    } else {
      assert.deepEqual(JSON.parse(bytes), JSON.parse(original));
      assert.deepEqual(JSON.parse(bytes), JSON.parse(integrated));
    }
  }
}

function checkTraceChanges(recovered, candidate) {
  const { records, ...header } = recovered;
  const { records: newer, ...nextHeader } = candidate;
  assert.deepEqual(header, nextHeader);
  assert.equal(records.length, newer.length);
  let changed = 0;
  let receipts = 0;
  for (const [i, row] of records.entries()) {
    const next = newer[i];
    assert.equal(row.task.id, next.task.id);
    if (row.task.id === 'TASK-10.4') {
      assert.equal(row.implementation.state, 'proposed');
      assert.equal(row.verification.status, 'unverified');
      assert.deepEqual(row.verification.receipts, []);
      assert.equal(row.blockers[0].status, 'active');
      assert.equal(next.verification.status, 'pass');
      assert.deepEqual(next.blockers, []);
    } else if (row.task.id === 'TASK-10.5') {
      assert.equal(row.blockers[0].reason, 'Independent review has not passed.');
      for (const key of ['reason', 'nextAction']) {
        assert.notEqual(row.blockers[0][key], next.blockers[0][key]);
        row.blockers[0][key] = next.blockers[0][key];
      }
      assert.deepEqual(row, next);
    } else {
      let differences = 0;
      for (const [j, entry] of row.verification.receipts.entries()) {
        const current = next.verification.receipts[j].evidenceDigest;
        if (entry.evidenceDigest !== current) {
          differences++;
          entry.evidenceDigest = current;
        }
      }
      if (differences) changed++;
      receipts += differences;
      assert.deepEqual(row, next);
    }
  }
  assert.deepEqual([changed, receipts], [20, 26]);
}

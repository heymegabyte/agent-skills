import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../../..');
const change = 'operational-prompt-hydration-workflow';
const directory = 'openspec/changes/' + change + '/';
const archive = join(root, 'openspec/changes/archive/2026-11-29-' + change, 'evidence');
const base = '89e5c7d747db31572768c0c449701f5b4a80d5b9';
const patch = '934d2bb2fc249af59b436291a2a9041808953482';
const main = 'b57f593caa92835d166aa7024944582887bc4ed2';
const candidate = '04490ce5d118939a051b0c6fb51c786bec96c2f9';
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const invoke = (input, ...args) =>
  execFileSync('git', ['--no-replace-objects', ...args], {
    cwd: root,
    input,
    env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
const git = (...args) => invoke(undefined, ...args);
const blob = (rev, path) => git('cat-file', 'blob', rev + ':' + path);
const receipt = (rev, name) => blob(rev, directory + 'evidence/' + name);
const paths = {
  checker: 'bin/check-theme-tools-skill-integration.mjs',
  test: 'bin/__tests__/theme-tools-skill-integration.test.mjs',
  contract: 'rules/theme-tools-skill-integration.md',
  mapping: 'config/theme-tools-skill-map.json',
};
const relocated = [
  'task-8.3-blocked-release.json',
  'task-9.2-installation.json',
  'task-9.3-runtime-loading.json',
  'task-10.3-evaluation.json',
  'task-10.3-evaluation.schema.json',
  'task-10.3-review.json',
];
const originals = {
  repair: [
    'task-10.4-findings-remediation.json',
    'eb8f03a6dec300b4bb8d679eea0292895e2c70abd7a52dbc5cc5375c15d408d6',
  ],
  final: [
    'task-10.4-final-architecture-review.json',
    '5e9387df8145e2b3e8beacdb662d79ddcb48f284fab8bfb4a8affde7c1d8062f',
  ],
  review: [
    'task-10.4-architecture-verification-codex.json',
    'cd7eaf762157b9c34316cb0c81618e147088f101adce3016efa3b789183d2d9c',
  ],
};

export function loadRecords() {
  return Object.fromEntries(
    Object.entries(originals).map(([key, [name, expected]]) => {
      const bytes = readFileSync(join(archive, name));
      assert.equal(digest(bytes), expected, name);
      return [key, JSON.parse(bytes)];
    }),
  );
}

export function checkReview({ repair, final, review }) {
  const { reviewer, reviewedEvidence: evidence, blockedExternalEdge: edge } = final;
  const { sources } = review;
  assert.equal(final.changeId, change);
  assert.equal(final.taskId, '10.4');
  assert.equal(final.archiveReady, false);
  assert.equal(final.verdict, 'PASS_WITH_BLOCKED_EXTERNAL_EDGE');
  assert.equal(evidence.agentSkillsRemoteMain, main);
  assert.equal(evidence.editableHead, sources.editableAgentSkillsHead);
  assert.equal(evidence.themeToolsSourceCommit, sources.pushedThemeToolsMain);
  assert.equal(evidence.deliveryTraceDigest, sources.deliveryTraceDigest);
  assert.deepEqual(evidence.hostedCi, {
    runId: sources.hostedCiRunId,
    headSha: main,
    conclusion: 'success',
    url: 'https://github.com/heymegabyte/agent-skills/actions/runs/' + sources.hostedCiRunId,
  });
  const input = [
    reviewer.identity,
    reviewer.reviewedAt,
    main,
    evidence.deliveryTraceDigest.slice(7),
    final.verdict,
    final.archiveReady,
  ].join('|');
  assert.equal(reviewer.signatureInput, input);
  assert.equal(reviewer.signatureDigest, 'sha256:' + digest(input));
  assert.equal(edge.releaseClaimed, false);
  assert.equal(edge.consumerAdoptionClaimed, false);
  assert.equal(edge.qualificationJobsStarted, false);
  assert.equal(edge.state, repair.preservedBlocker.status);
  assert.equal(edge.taskId, repair.preservedBlocker.task);
  assert.deepEqual(
    final.deliveryTraceAssessment.pendingTaskIds.map((id) => 'TASK-' + id),
    review.traceReview.pendingTaskIds,
  );
  assert.equal(repair.failedCi.revision, base);
  assert.equal(repair.correctivePatch.integrationBase, base);
  assert.equal(repair.credentialsIncluded, false);
  assert.equal(repair.status, 'corrective-local-verification-pass-remote-pending');
  assert.deepEqual(
    repair.evidenceRelocation.files.map((r) => r.path),
    relocated,
  );
  for (const [role, path] of Object.entries(paths))
    assert.equal(repair.correctivePatch[role].path, path);
  assert.equal(repair.verification.length, 6);
  for (const row of repair.verification) assert.equal(row.status, 'PASS');
}

export function checkCandidate(ledger, tasks, final) {
  const { records } = ledger;
  const summary = final.deliveryTraceAssessment;
  const entries = [...tasks.matchAll(/^- \[([ x])\] (\d+\.\d+) /gm)];
  const pending = entries.filter((m) => m[1] === ' ').map((m) => m[2]);
  assert.equal(ledger.sourceRevision, main);
  assert.equal(records.length, summary.tasks);
  assert.equal(new Set(records.map((r) => r.requirement.id)).size, summary.requirements);
  assert.deepEqual(records.map((r) => r.task.id).sort(), entries.map((m) => 'TASK-' + m[2]).sort());
  assert.deepEqual(pending, summary.pendingTaskIds);
  assert.equal(pending.length, summary.pending);
  let integrated = 0;
  let ciPassed = 0;
  for (const { task, integration, verification } of records) {
    const id = task.id.slice(5);
    if (pending.includes(id)) {
      assert.equal(integration.status, 'pending');
      assert.equal(verification.status, id === '10.4' ? 'pass' : 'unverified');
      continue;
    }
    const theme = id === '8.2';
    const revision = theme ? final.reviewedEvidence.themeToolsSourceCommit : main;
    const repo = theme ? 'theme.tools' : 'agent-skills';
    assert.equal(integration.status, 'integrated');
    assert.equal(verification.status, 'pass');
    assert.equal(integration.integratedCommit, revision);
    assert.equal(integration.testedTree, revision);
    assert.equal(integration.remote.observedSha, revision);
    assert.equal(integration.remote.repository, 'https://github.com/heymegabyte/' + repo + '.git');
    assert.equal(integration.remote.branch, 'main');
    assert.equal(integration.remote.status, 'observed-main');
    assert.equal(integration.remote.ciStatus, theme ? 'unverified' : 'pass');
    integrated++;
    if (!theme) ciPassed++;
  }
  assert.equal(integrated, summary.implementedVerifiedIntegratedRemoteObserved);
  return { integrated, ciPassed, pending: pending.length };
}

export function loadCandidate() {
  const refs = [base, patch, main, candidate, ...stages];
  const objects = invoke(refs.join('\n') + '\n', 'cat-file', '--batch-check')
    .toString()
    .trim()
    .split('\n');
  assert.equal(objects.length, refs.length);
  for (const [index, rev] of refs.entries()) {
    if (objects[index] === rev + ' missing') {
      throw Object.assign(new Error('Missing historical revision ' + rev), {
        code: 'MISSING_HISTORY',
      });
    }
    assert.ok(objects[index].startsWith(rev + ' commit '));
  }
  return {
    ledger: JSON.parse(blob(candidate, directory + 'delivery-trace.json')),
    tasks: blob(main, directory + 'tasks.md').toString(),
    final: loadRecords().final,
  };
}

const syncBase = '61f41f6938b6ac765ebaafe287fbaa13a08db521';
const sync = '4b3dc20add8484b32fa39d5f3feacea4d107bacd';
const source = '4f87b02d7c7285c26ae45e20710b3a6c9e6703f6';
const reconciled = 'ccd9b1c7a64c992b6072e9e0efd30b7269c7c18a';
const restored = '561afb1c621d63ae04e1ed17addcfb93814525fe';
const applied = 'a6518f8ccb6f2c7f066265cdfba9f0220654f84e';
const archived = '71f03c31965d150227205e9d16b48f75f4f74269';
const stages = [syncBase, sync, source, reconciled, restored, applied, archived];

function blocks(text, heading) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => heading.test(line));
  assert.ok(start >= 0, 'Missing requirements section');
  const result = new Map();
  let current;
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,2} /.test(line)) break;
    if (/^### Requirement: \S/.test(line)) {
      assert.ok(!result.has(line), 'Duplicate ' + line);
      current = [];
      result.set(line, current);
    } else if (/^### /.test(line)) current = undefined;
    else if (current && line.trim()) current.push(line);
  }
  return result;
}

export function checkRequirements(delta, spec) {
  const expected = blocks(delta, /^## (ADDED|MODIFIED) Requirements$/);
  const actual = blocks(spec, /^## Requirements$/);
  assert.ok(expected.size > 0);
  for (const [title, lines] of expected) {
    assert.ok(lines.length > 0);
    assert.deepEqual(actual.get(title), lines, title);
  }
  return expected.size;
}

function syncReceipt(revision, name, expected) {
  const bytes = receipt(revision, name);
  assert.equal(digest(bytes), expected);
  assert.deepEqual(readFileSync(join(archive, name)), bytes);
  return JSON.parse(bytes);
}

function checkSync() {
  for (let i = 1; i < stages.length; i++)
    git('merge-base', '--is-ancestor', stages[i - 1], stages[i]);
  assert.equal(
    git('rev-parse', sync + '^')
      .toString()
      .trim(),
    syncBase,
  );
  const partial = syncReceipt(
    sync,
    'task-10.7-partial-spec-sync.json',
    'dedde578414fe0c2a529e77029e60ca1581c3c5d62450f682e1901d2c851e32e',
  );
  const later = syncReceipt(
    reconciled,
    'task-10.7-reconciliation.json',
    'f30a814506ed5e56400e06559924f18fd29d1d72a451fcb5aec87988cc9259c4',
  );
  assert.equal(partial.sourceRevision, syncBase);
  assert.equal(partial.archiveReady, false);
  assert.equal(partial.status, 'partial-sync-valid-blocked');
  assert.ok(Object.values(partial.taskState).every((v) => v === false));
  assert.deepEqual(partial.externalBlocker.taskIds, ['8.3', '8.4', '8.5']);
  assert.equal(later.sourceRevision, source);
  assert.equal(later.status, 'BLOCKED_PLANNING_RECONCILIATION');
  assert.deepEqual(
    later.verifiedRepairs.map((r) => r.status),
    ['PASS', 'PASS', 'PASS', 'BLOCKED'],
  );
  const state = later.specSync;
  assert.equal(state.status, 'BLOCKED');
  assert.equal(state.unchangedBecauseAlreadySynchronized, true);
  const added = state.syncedCapabilities;
  const missing = state.blockedCapabilities.map((row) => row.capability);
  const list = (rev, path) =>
    git('ls-tree', '--name-only', rev + ':' + path)
      .toString()
      .trim()
      .split('\n');
  assert.deepEqual(list(syncBase, directory + 'specs'), [...added, ...missing].sort());
  assert.equal(git('ls-tree', syncBase, '--', 'openspec/specs').length, 0);
  assert.deepEqual(list(sync, 'openspec/specs'), added);
  assert.deepEqual(
    partial.syncedCapabilities.map((r) => r.id),
    added,
  );
  assert.deepEqual(
    partial.structuralBlockers.map((r) => r.id),
    missing.map((id) => id + '-missing-main-spec'),
  );
  const { items, passed, failed } = partial.validation;
  assert.deepEqual([items, passed, failed], [added.length, added.length, 0]);
  let requirements = 0;
  for (const id of [...added, ...missing]) {
    const path = 'openspec/specs/' + id + '/spec.md';
    const deltaPath = directory + 'specs/' + id + '/spec.md';
    const delta = blob(syncBase, deltaPath).toString();
    if (added.includes(id)) {
      assert.match(delta, /^## ADDED Requirements$/m);
      assert.deepEqual(
        partial.syncedCapabilities.find((r) => r.id === id),
        { id, path, strictValidation: 'pass' },
      );
      for (const rev of [sync, source, reconciled])
        checkRequirements(delta, blob(rev, path).toString());
    } else {
      const blocker = partial.structuralBlockers[missing.indexOf(id)];
      assert.equal(blocker.operation, 'MODIFIED-only');
      assert.equal(blocker.deltaPath, deltaPath);
      assert.match(delta, /^## MODIFIED Requirements$/m);
      for (const rev of [source, reconciled, restored + '^'])
        assert.equal(git('ls-tree', rev, '--', path).length, 0);
      const baseline = blocks(blob(restored, path).toString(), /^## Requirements$/);
      for (const [title, lines] of blocks(delta, /^## MODIFIED Requirements$/)) {
        assert.ok(baseline.has(title), title);
        assert.notDeepEqual(baseline.get(title), lines);
      }
      checkRequirements(delta, blob(applied, path).toString());
    }
    requirements += checkRequirements(delta, blob(archived, path).toString());
  }
  const tasks = blob(
    archived,
    'openspec/changes/archive/2026-11-29-' + change + '/tasks.md',
  ).toString();
  for (const task of [...partial.externalBlocker.taskIds, '10.7'])
    assert.ok(tasks.includes('- [x] ' + task + ' '));
  return { initial: added.length, restored: missing.length, requirements };
}

export function audit() {
  const records = loadRecords();
  checkReview(records);
  const { repair, final, review } = records;
  const { ledger, tasks } = loadCandidate();
  for (const [parent, child] of [
    [base, patch],
    [patch, main],
    [main, candidate],
  ]) {
    assert.equal(
      git('rev-parse', child + '^')
        .toString()
        .trim(),
      parent,
    );
  }
  for (const [role, [name, expected]] of Object.entries(originals)) {
    assert.equal(digest(receipt(role === 'repair' ? patch : candidate, name)), expected);
  }
  const workflow = blob(base, '.github/workflows/publish.yml').toString();
  assert.ok(workflow.includes('run: node ' + paths.checker));
  assert.equal(git('ls-tree', base, '--', paths.checker).length, 0);
  for (const [role, path] of Object.entries(paths)) {
    assert.equal(digest(blob(patch, path)), repair.correctivePatch[role].sha256);
    assert.equal(digest(blob(main, path)), repair.correctivePatch[role].sha256);
  }
  const conflicts = [];
  const compare = (name, claimed, data) => {
    const observed = 'sha256:' + digest(data);
    if (observed !== claimed) conflicts.push({ name, claimed, observed });
  };
  for (const { path, sha256 } of repair.evidenceRelocation.files) {
    const data = receipt(patch, path);
    assert.equal(digest(data), digest(receipt(main, path)));
    if (path === 'task-10.3-evaluation.schema.json') compare('schema', 'sha256:' + sha256, data);
    else assert.equal(digest(data), sha256);
  }
  const matchedRelocations = relocated.length - conflicts.length;
  const evidence = final.reviewedEvidence;
  assert.equal('sha256:' + digest(tasks), evidence.tasksDigest);
  for (const [index, field] of [
    'releaseBlocker',
    'installationReceipt',
    'runtimeLoadingReceipt',
    'propagationEvaluation',
  ].entries()) {
    assert.equal('sha256:' + digest(receipt(main, relocated[index])), evidence[field + 'Digest']);
  }
  compare('remediation', review.sources.remediationDigest, receipt(main, originals.repair[0]));
  compare(
    'deliveryTrace',
    evidence.deliveryTraceDigest,
    blob(main, directory + 'delivery-trace.json'),
  );
  const candidateDigest = 'sha256:' + digest(blob(candidate, directory + 'delivery-trace.json'));
  assert.notEqual(candidateDigest, evidence.deliveryTraceDigest);
  const [blocker, installation, runtime] = relocated
    .slice(0, 3)
    .map((name) => JSON.parse(receipt(main, name)));
  const edge = final.blockedExternalEdge;
  assert.equal(edge.sourceCommit, blocker.package.sourceCommit);
  assert.equal(edge.package, blocker.package.name);
  assert.equal(edge.expectedVersion, blocker.package.expectedNextVersion);
  assert.equal(edge.observedVersion, blocker.registryObservation.observedVersion);
  assert.equal(blocker.qualificationRuns.length, 3);
  for (const job of blocker.qualificationRuns) {
    assert.equal(job.sourceCommit, edge.sourceCommit);
    assert.equal(job.status, 'failure');
    assert.equal(job.stepsStarted, false);
  }
  const live = final.installedAndLiveAssessment;
  assert.equal(live.explicitCleanInstalledRevision, base);
  assert.equal(installation.source.revision, base);
  assert.equal(runtime.source.selectedRevision, base);
  assert.equal(
    live.policyDigest,
    'sha256:' + digest(blob(base, 'policies/operational-prompt-hydration.md')),
  );
  for (const record of [installation, runtime]) {
    assert.equal(record.policy.id, live.policyId);
    assert.equal(record.policy.version, live.policyVersion);
    assert.equal(record.policy.digest, live.policyDigest);
  }
  return {
    complete: conflicts.length === 0,
    conflicts,
    candidateDigest,
    matchedRelocations,
    correctiveFiles: Object.keys(paths).length,
    specSync: checkSync(),
    ...checkCandidate(ledger, tasks, final),
  };
}

if (import.meta.main) {
  try {
    const report = audit();
    console.log(JSON.stringify(report, null, 2));
    if (!report.complete) process.exitCode = 1;
  } catch (error) {
    console.error(
      error.code === 'MISSING_HISTORY' ? error.message : 'Archive consistency check failed',
    );
    process.exitCode = 2;
  }
}

import { isRecordedInstant } from '../bin/validate-schema-instance.ts';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const archive = join(root, 'openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/evidence');
const read = name => JSON.parse(readFileSync(join(archive, 'task-' + name + '.json'), 'utf8'));
const original = {
  install: read('9.2-installation'),
  runtime: read('9.3-runtime-loading'),
  matrix: read('9.4-capability-matrix'),
};
const revision = '89e5c7d747db31572768c0c449701f5b4a80d5b9';

function verify({ install, runtime, matrix }) {
  assert.deepEqual([install.taskId, runtime.taskId, matrix.taskId], ['9.2', '9.3', '9.4']);
  assert.equal(install.authorityBoundary, 'user-controlled-customization-only');
  assert.equal(install.result, 'pass');
  assert.equal(runtime.result, 'pass');
  assert.equal(runtime.evidenceStrength, 'live-subscription-cli');
  assert.equal(runtime.providerCapability.paygUsed, false);
  assert.equal(runtime.unsupportedAttempt.executionStarted, false);
  assert.equal(runtime.unsupportedAttempt.fallbackUsed, false);
  assert.equal(runtime.unsupportedAttempt.result, 'unsupported');
  assert.deepEqual(runtime.safety, {
    credentialsPrinted: false, providerApiKeysUsed: false, externalCommunicationPerformed: false,
    repositoryMutationPerformed: false, providerControlledInstructionAuthorityClaimed: false,
  });
  const times = [install.capturedAt, matrix.observedAt, runtime.capturedAt];
  assert.ok(times.every(isRecordedInstant));
  assert.ok(Date.parse(times[0]) < Date.parse(times[1]) && Date.parse(times[1]) < Date.parse(times[2]));

  const targets = new Map(install.targets.map(row => [row.id, row]));
  assert.equal(targets.size, install.targets.length);
  assert.deepEqual([...targets.keys()].sort(), ['claude', 'codex', 'gemini', 'openclaw', 'opencode', 'paperclip', 'plugin']);
  assert.deepEqual(matrix.targets.map(row => row.id).sort(), [...targets.keys()].filter(id => id !== 'plugin').sort());
  for (const ref of [install.source.revision, install.source.remoteMainRevision, targets.get('plugin').revision,
    runtime.source.selectedRevision, matrix.installedSource.revision]) assert.equal(ref, revision);
  assert.equal(runtime.source.installedPath, install.source.path);
  assert.equal(targets.get('plugin').target, install.source.path);
  assert.deepEqual([install.source.clean, runtime.source.cleanBeforeAndAfter, matrix.installedSource.clean], [true, true, true]);
  const { policySourceRevision, ...policy } = install.policy;
  assert.equal(policySourceRevision, policy.digest.slice(7, 47));
  assert.deepEqual(runtime.policy, { ...policy, sourceRevision: policySourceRevision });

  for (const row of matrix.targets) {
    const installed = targets.get(row.id);
    assert.equal(row.nativePromptHook.status === 'passed', installed.nativePromptHook ?? false);
    if (['paperclip', 'openclaw'].includes(row.id)) {
      assert.equal(installed.fixtureStatus, 'hydrated');
      assert.equal(installed.supportLevel, 'profile-wrapper');
      assert.equal(installed.nativePromptHook, false);
    } else {
      assert.equal(installed.unmanagedBytesPreserved, true);
      assert.equal(installed.driftCheck, 'pass');
    }
    assert.equal(row.explicitWrapper.status, 'passed');
    assert.ok(['not-run', 'blocked', 'unavailable'].includes(row.liveProviderExecution.status));
    assert.equal(row.evidenceStrength.includes('live-provider'), false);
  }
  assert.equal(matrix.probePolicy.liveTurnsRequested, false);
  assert.equal(matrix.summary.liveExecutionsObserved, 0);

  const { coordinator, worker, delegationValidation } = runtime;
  for (const role of ['coordinator', 'worker']) {
    const run = runtime[role];
    assert.equal(run.role, role);
    assert.equal(run.skillInvocation, 'bin/prompt-hydration-entry.mjs --harness ' + role);
    assert.equal(run.hydration.harness, role);
    assert.equal(run.hydration.stage, 'Prompt Hydration');
    assert.equal(run.hydration.status, 'hydrated');
    assert.equal(run.observedPolicyMatch, true);
    assert.match(run.hydration.id, /^hydration-[0-9a-f]{12}$/);
    assert.match(run.threadId, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    for (const hash of [run.rawTranscriptSha256, run.rawFinalSha256]) assert.match(hash, /^[0-9a-f]{64}$/);
    assert.equal(delegationValidation[role + 'FirstStage'], run.hydration.stage);
  }
  for (const key of ['threadId', 'rawTranscriptSha256', 'rawFinalSha256']) assert.notEqual(worker[key], coordinator[key]);
  assert.notEqual(worker.hydration.id, coordinator.hydration.id);
  assert.equal(worker.coordinatorHydrationIdObserved, coordinator.hydration.id);
  for (const field of ['samePolicyId', 'samePolicyVersion', 'samePolicyDigest', 'samePolicySourceRevision',
    'sameSelectedSourceRevision', 'workerReceivedCoordinatorHandoff']) assert.equal(delegationValidation[field], true);
}

function verifyObjects({ install, runtime, matrix }, tree, blob) {
  const byId = id => install.targets.find(row => row.id === id);
  assert.equal(byId('plugin').treeDigest, 'git-tree:' + tree);
  const digest = path => 'sha256:' + createHash('sha256').update(blob(path)).digest('hex');
  const canonical = 'policies/operational-prompt-hydration.md';
  assert.equal(install.policy.digest, digest(canonical));
  const header = blob(canonical).toString().split('\n---\n')[0].split('\n');
  assert.ok(header.includes('policy_id: ' + install.policy.id));
  assert.ok(header.includes('policy_version: ' + install.policy.version));
  assert.equal(matrix.installedSource.entrypointManifestDigest, digest('config/prompt-hydration-entrypoints.json'));
  assert.equal(matrix.installedSource.hookManifestDigest, digest('hooks/hooks.json'));
  assert.equal(byId('claude').hookDigest, digest('bin/prompt-hydration-hook.mjs'));
  const hooks = JSON.parse(blob('hooks/hooks.json')).hooks.UserPromptSubmit;
  assert.ok(hooks.flatMap(group => group.hooks).some(hook =>
    hook.type === 'command' && hook.command === 'node ${CLAUDE_PLUGIN_ROOT}/bin/prompt-hydration-hook.mjs'));
  const { entrypoints } = JSON.parse(blob('config/prompt-hydration-entrypoints.json'));
  for (const id of ['paperclip', 'openclaw']) {
    assert.equal(byId(id).wrapperDigest, digest('bin/prompt-hydration-entry.mjs'));
    const command = entrypoints.find(row => row.harness === id).command;
    assert.equal(byId(id).target, install.source.path + '/' + command.slice('node '.length));
  }
  for (const role of ['coordinator', 'worker']) {
    assert.equal(entrypoints.find(row => row.harness === role).command, 'node ' + runtime[role].skillInvocation);
  }
}

test('installation, handoff and controlled observations refer to one historical policy', () => {
  verify(original);
});

for (const [name, mutate] of [
  ['missing scope declaration', x => { delete x.runtime.safety.repositoryMutationPerformed; }],
  ['source substitution', x => { x.install.source.remoteMainRevision = 'a'.repeat(40); }],
  ['policy substitution', x => { x.runtime.policy.digest = 'sha256:' + 'f'.repeat(64); }],
  ['duplicate profile', x => { x.install.targets[1] = x.install.targets[2]; }],
  ['handoff mismatch', x => { x.runtime.worker.coordinatorHydrationIdObserved = x.runtime.worker.hydration.id; }],
  ['reused transcript', x => { x.runtime.worker.rawTranscriptSha256 = x.runtime.coordinator.rawTranscriptSha256; }],
  ['unobserved execution', x => { x.matrix.targets[0].liveProviderExecution.status = 'passed'; }],
  ['hook promotion', x => { x.install.targets.at(-1).nativePromptHook = true; }],
  ['unsupported fallback', x => { x.runtime.unsupportedAttempt.fallbackUsed = true; }],
]) test('reject ' + name, () => {
  const copy = structuredClone(original);
  mutate(copy);
  assert.throws(() => verify(copy), assert.AssertionError);
});

test('historical tree, policy, hook and wrapper bytes agree with the receipts', t => {
  const git = (...args) => execFileSync('git', ['--no-replace-objects', ...args], {
    cwd: root, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    git('cat-file', '-e', revision + '^{commit}');
  } catch (error) {
    if (process.env.REQUIRE_ARCHIVE_HISTORY === '1') throw error;
    return t.skip('Historical installation commit unavailable locally');
  }
  const tree = git('rev-parse', revision + '^{tree}').toString().trim();
  const blob = path => git('cat-file', 'blob', revision + ':' + path);
  verifyObjects(original, tree, blob);
  const copy = structuredClone(original);
  copy.install.targets.find(row => row.id === 'paperclip').wrapperDigest = copy.install.policy.digest;
  assert.throws(() => verifyObjects(copy, tree, blob), assert.AssertionError);
});

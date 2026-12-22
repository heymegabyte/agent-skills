import { assertContextCheckpoint } from '../bin/context-checkpoint.ts';
import { fixtureResponsibilities } from './fixtures/responsibility-receipts.ts';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { bindRtkContextEvidence } from '../bin/context-rtk-evidence.ts';
import { captureContextWorktree } from '../bin/context-worktree.ts';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  claimRepositoryIntegrationWriterLease,
  completeTaskDispatch,
  createRunState,
  digest,
  dispatchReadyTaskInRun,
  registerDurableTask,
  recordContextCheckpoint,
  rebindContextCheckpoint,
  rebindContextCheckpointAtPath,
  recordContextCheckpointAtPath,
  resumeRunFromCheckpointAtPath,
  resumeRunFromCheckpoint,
  loadRunState,
  saveRunState,
  verifyRunState,
  type ReadyTaskDispatchInput,
  type RunState,
} from '../bin/orchestration-run-state.ts';

const matrix = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'fixtures', 'orchestration', 'operational-contract', 'resume-crash-matrix.json'), 'utf8'));
const expected = (id: string) => matrix.cases.find((candidate: { id: string }) => candidate.id === id).expected;
const taskDigest = digest({ task: 'resume-a' });
const brief = (now: string): ReadyTaskDispatchInput => ({ taskId: 'a', taskDigest, workerId: 'worker-a', centralOwner: 'integration-writer', objective: 'Resume task a', ownedPaths: ['src/a.ts'], acceptance: ['node --test a'], evidenceRefs: ['contract:a'], now });

function resume(state: RunState, overrides: Partial<Parameters<typeof resumeRunFromCheckpoint>[1]> = {}) {
  return resumeRunFromCheckpoint(state, {
    expectedStateDigest: state.stateDigest,
    expectedCheckpointId: state.checkpoints.at(-1)!.checkpointId,
    now: '2026-11-25T13:00:20.000Z',
    stallAfterMs: 10_000,
    centralOwner: 'integration-writer',
    blockedExternalEdges: [],
    ...overrides,
  });
}

test('crash before first dispatch launches the one unfinished ready task', () => {
  const state = registerDurableTask(createRunState('resume-before', 'resume'), { taskId: 'a', taskDigest, owner: 'worker-a' }, '2026-11-25T13:00:00.000Z');
  const path = join(mkdtempSync(join(tmpdir(), 'resume-crash-')), 'run.json');
  saveRunState(path, state);
  const result = resume(loadRunState(path), { readyBriefs: [brief('2026-11-25T13:00:20.000Z')] });
  assert.deepEqual({ launched: result.launched.length, reused: result.reused.length, inFlight: result.inFlight.length }, expected('before-first-dispatch'));
  assert.equal(result.state.dispatchExecutions.filter((execution) => execution.status === 'running').length, 1);
});

test('fresh in-flight dispatch is preserved and not relaunched', () => {
  const registered = registerDurableTask(createRunState('resume-inflight', 'resume'), { taskId: 'a', taskDigest, owner: 'worker-a' }, '2026-11-25T13:00:00.000Z');
  const launched = dispatchReadyTaskInRun(registered, brief('2026-11-25T13:00:01.000Z'));
  const result = resume(launched.state, { now: '2026-11-25T13:00:05.000Z' });
  assert.deepEqual({ launched: result.launched.length, reused: result.reused.length, inFlight: result.inFlight.length }, expected('after-dispatch-before-receipt'));
  assert.equal(result.state.dispatchExecutions.length, 1);
});

test('stalled execution reassigns exactly once from its persisted brief', () => {
  const registered = registerDurableTask(createRunState('resume-stalled', 'resume'), { taskId: 'a', taskDigest, owner: 'worker-a' }, '2026-11-25T13:00:00.000Z');
  const launched = dispatchReadyTaskInRun(registered, brief('2026-11-25T13:00:01.000Z'));
  const result = resume(launched.state, { reassignmentWorkers: { [launched.execution.dispatchId]: 'worker-b' } });
  assert.deepEqual({ launched: result.launched.length, reused: result.reused.length, inFlight: result.inFlight.length }, expected('after-stall'));
  assert.equal(result.state.dispatchExecutions.at(-1)?.attempt, 2);
  assert.equal(result.state.dispatchExecutions.filter((execution) => execution.status === 'running').length, 1);
});

test('completed receipt is reused and never relaunched', () => {
  const registered = registerDurableTask(createRunState('resume-complete', 'resume'), { taskId: 'a', taskDigest, owner: 'worker-a' }, '2026-11-25T13:00:00.000Z');
  const launched = dispatchReadyTaskInRun(registered, brief('2026-11-25T13:00:01.000Z'));
  const completed = completeTaskDispatch(launched.state, { dispatchId: launched.execution.dispatchId, workerId: 'worker-a', receiptRef: 'receipt:a:pass', ...fixtureResponsibilities('docs:a:pass', 'learning:a:pass', '2026-11-25T13:00:02.000Z'), now: '2026-11-25T13:00:02.000Z' });
  const result = resume(completed);
  assert.deepEqual({ launched: result.launched.length, reused: result.reused.length, inFlight: result.inFlight.length }, expected('after-completion-receipt'));
  assert.deepEqual(result.reused, ['receipt:a:pass']);
});

test('blocked external edges and absent briefs remain exact resumable blockers', () => {
  const state = registerDurableTask(createRunState('resume-blocked', 'resume'), { taskId: 'a', taskDigest, owner: 'worker-a' }, '2026-11-25T13:00:00.000Z');
  const result = resume(state, { blockedExternalEdges: ['release:@theme.tools/ui:published-version'] });
  assert.equal(result.preservedBlocked.includes('release:@theme.tools/ui:published-version'), expected('blocked-external-edge').preserved);
  assert.ok(result.preservedBlocked.some((edge) => edge.startsWith('missing-brief:')));
});

test('safe leases restore while expired leases remain explicitly recoverable', () => {
  let safe = createRunState('resume-lease-safe', 'resume');
  safe = claimRepositoryIntegrationWriterLease(safe, { repository: 'repo-safe', claimantRunId: 'run-a', now: '2026-11-25T13:00:00.000Z', ttlMs: 60_000 }).state;
  safe = claimRepositoryIntegrationWriterLease(safe, { repository: 'repo-expired', claimantRunId: 'run-a', now: '2026-11-25T12:59:00.000Z', ttlMs: 10_000 }).state;
  const result = resume(safe);
  assert.deepEqual({ restored: result.restoredLeases.length, recoverable: result.recoverableLeases.length }, expected('lease-boundary'));
});

test('resume rejects stale state or checkpoint digests and preserves a valid state', () => {
  const state = registerDurableTask(createRunState('resume-digest', 'resume'), { taskId: 'a', taskDigest, owner: 'worker-a' });
  assert.throws(() => resume(state, { expectedStateDigest: digest('stale') }), /state digest mismatch/);
  assert.throws(() => resume(state, { expectedCheckpointId: digest('stale') }), /checkpoint digest mismatch/);
  assert.doesNotThrow(() => verifyRunState(state));
});

test('persisted context enforces worktree identity, policy and expiry before dispatch', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'resume-context-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const checkout = join(root, 'worktree');
  execFileSync('git', ['init', '-q', checkout]);
  execFileSync('git', ['-C', checkout, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-qm', 'fixture']);
  const time = '2026-11-25T13:00:00.000Z';
  const registered = registerDurableTask(createRunState('resume-context', 'resume'), { taskId: 'a', taskDigest, owner: 'worker-a' }, time);
  const evidenceFile = join(root, 'diagnostic');
  const originalBytes = Buffer.from('fixture diagnostic café\r\n');
  writeFileSync(evidenceFile, originalBytes);
  const scope = { repoId: 'fixture', checkout, policyVersion: '1.5.0' };
  const contextScope = {
    ...scope,
    resolveEvidence: (reference: string) => reference === 'artifact:diagnostic' ? readFileSync(evidenceFile) : undefined,
  };
  const state = recordContextCheckpoint(registered, {
    worktree: captureContextWorktree('fixture', checkout),
    taskId: 'a',
    policyVersion: '1.5.0',
    toolVersions: { rtk: '1.2.1' },
    graph: { project: 'fixture', generation: 'source-generation', scope: 'worktree' },
    evidence: [{ reference: 'artifact:diagnostic', sha256: createHash('sha256').update(originalBytes).digest('hex'), complete: true }],
    decisions: [],
    failedAttempts: [],
    uncertainties: [],
    tests: [],
    nextAction: 'Run the focused check',
    expiresAt: '2026-11-25T13:01:00.000Z',
  }, time);
  const path = join(root, 'run.json');
  saveRunState(path, state);
  const loaded = loadRunState(path);
  assert.equal(loaded.checkpoints.at(-1)?.context?.evidence[0].reference, 'artifact:diagnostic');
  assert.throws(() => resume(loaded), /requires current context scope/);
  assert.throws(() => resume(loaded, { contextScope: { ...contextScope, policyVersion: '2.0.0' } }), /policy changed/);
  assert.throws(() => resume(loaded, { contextScope, now: '2026-11-25T13:01:00.000Z' }), /expired/);
  assert.throws(() => resume(loaded, { contextScope: scope }), /evidence unavailable/);
  assert.doesNotThrow(() => resume(loaded, { contextScope }));
  writeFileSync(evidenceFile, 'fixture diagnostic café\n');
  assert.throws(() => resume(loaded, { contextScope }), /evidence digest mismatch/);
  writeFileSync(evidenceFile, originalBytes);
  writeFileSync(join(checkout, 'changed.ts'), 'export const changed = true;\n');
  assert.throws(() => resume(loaded, { contextScope }), /dirtyFingerprint/);
  const otherCheckout = join(root, 'other');
  execFileSync('git', ['-C', checkout, 'worktree', 'add', '--detach', otherCheckout]);
  const multi = registerDurableTask(loaded, { taskId: 'b', taskDigest: digest({ task: 'b' }), owner: 'worker-b' }, time);
  const otherScope = { ...contextScope, checkout: otherCheckout };
  const latest = recordContextCheckpoint(multi, {
    ...loaded.checkpoints.at(-1)!.context!,
    taskId: 'b',
    worktree: captureContextWorktree('fixture', otherCheckout),
  }, time);
  assert.throws(() => resume(latest, { contextScopes: new Map([['b', otherScope]]) }), /scope for task a/);
  const contextScopes = new Map([['a', contextScope], ['b', otherScope]]);
  assert.throws(() => resume(latest, { contextScopes }), /dirtyFingerprint/);
  rmSync(join(checkout, 'changed.ts'));
  assert.doesNotThrow(() => resume(latest, { contextScopes }));
  const handoff = { taskId: 'a', expectedCheckpointId: loaded.checkpoints.at(-1)!.checkpointId, destination: otherScope, recordedAt: '2026-11-25T13:00:10.000Z' };
  assert.throws(() => resume(loaded, { contextScope: otherScope }), /worktreeRoot/);
  assert.throws(() => rebindContextCheckpoint(latest, handoff), /digest mismatch/);
  assert.throws(() => rebindContextCheckpoint(loaded, { ...handoff, destination: { ...otherScope, resolveEvidence: () => Buffer.from('tampered') } }), /evidence digest mismatch/);
  const rebound = rebindContextCheckpoint(loaded, handoff);
  assert.equal(rebound.checkpoints.at(-1)?.action, 'context-handoff');
  assert.equal(rebound.checkpoints.at(-1)?.context?.graph, undefined);
  assert.equal(rebound.checkpoints.at(-1)?.context?.expiresAt, loaded.checkpoints.at(-1)?.context?.expiresAt);
  assert.doesNotThrow(() => resume(rebound, { contextScope: otherScope }));
  assert.throws(() => resume(rebound, { contextScope }), /worktreeRoot/);
  assert.throws(() => saveRunState(path, registered), /stale/);
  assert.equal(loadRunState(path).stateDigest, loaded.stateDigest);
  const freshPath = join(root, 'fresh-run.json');
  saveRunState(freshPath, registered);
  const originalManifest = loaded.checkpoints.at(-1)!.context!;
  const fileCheckpoint = recordContextCheckpointAtPath(freshPath, {
    expectedStateDigest: registered.stateDigest, context: originalManifest, recordedAt: time,
  });
  assert.throws(() => recordContextCheckpointAtPath(freshPath, {
    expectedStateDigest: registered.stateDigest, context: originalManifest, recordedAt: time,
  }), /state digest mismatch/);
  const fileRebound = rebindContextCheckpointAtPath(freshPath, {
    ...handoff, expectedCheckpointId: fileCheckpoint.checkpoints.at(-1)!.checkpointId,
  });
  const resumeInput = {
    expectedStateDigest: fileRebound.stateDigest, expectedCheckpointId: fileRebound.checkpoints.at(-1)!.checkpointId,
    now: '2026-11-25T13:00:20.000Z', stallAfterMs: 10_000, centralOwner: 'integration-writer',
    contextScope: otherScope, readyBriefs: [brief('2026-11-25T13:00:20.000Z')],
  };
  const fileResume = resumeRunFromCheckpointAtPath(freshPath, resumeInput);
  assert.equal(fileResume.launched.length, 1);
  assert.equal(loadRunState(freshPath).stateDigest, fileResume.state.stateDigest);
  assert.throws(() => resumeRunFromCheckpointAtPath(freshPath, resumeInput), /state digest mismatch/);
});

test('context evidence resolver recovers exact bytes from the existing RTK store', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'context-rtk-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const original = Buffer.from('Unicode café\r\n\0');
  const artifact = execFileSync('python3', [
    '-B', '-c',
    'import sys; from rtk_artifacts import Artifacts; print(Artifacts(sys.argv[1]).retain(sys.stdin.buffer.read()))',
    root,
  ], { cwd: join(import.meta.dirname, '..', 'control-plane'), input: original }).toString().trim();
  const resolve = bindRtkContextEvidence(new Map([[artifact, root]]));
  assert.deepEqual(resolve(`rtk:${artifact}`), original);
  assert.equal(resolve('rtk:../diagnostic'), undefined);
  assert.equal(bindRtkContextEvidence(new Map())(`rtk:${artifact}`), undefined);
  rmSync(join(root, artifact));
  assert.equal(resolve(`rtk:${artifact}`), undefined);
});

test('checkpoint evidence cannot repeat a reference or use malformed RTK names', () => {
  const sha256 = 'a'.repeat(64);
  const reference = 'rtk:' + 'f'.repeat(32);
  const entry = { sha256, reference, complete: true };
  const context = {
    taskId:'test', worktree:{repoId:'r',worktreeRoot:'/repo',commit:'a'.repeat(40),dirtyFingerprint:sha256},
    policyVersion:'test', toolVersions:{rtk:'1.2.1'}, decisions:[], failedAttempts:[], uncertainties:[], tests:[],
    nextAction:'verify', expiresAt:'2026-02-01T00:00:00Z',
  };
  const check = (evidence: unknown[]) => assertContextCheckpoint({ ...context, evidence },'2026-01-01T00:00:00Z');
  check([entry, { ...entry, reference:'artifact:diagnostic' }]);
  assert.throws(() => check([entry, { ...entry, complete:false }]), /evidence/);
  assert.throws(() => check([{ ...entry, reference:'rtk:invalid' }]), /evidence/);
});

test('bound RTK recovery ignores Python startup output and malformed host paths', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'context-rtk-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const id = 'b'.repeat(32);
  const key = 'rtk:' + id;
  writeFileSync(join(root, id), Buffer.from([255,0,10]), { mode: 0o600 });
  writeFileSync(join(root,'sitecustomize.py'), 'print("unrelated startup output")\n');
  const prior = process.env.PYTHONPATH;
  try {
    process.env.PYTHONPATH = root;
    assert.deepEqual(bindRtkContextEvidence(new Map([[id, root]]))(key), Buffer.from([255,0,10]));
    assert.equal(bindRtkContextEvidence(new Map([[id, root+'\0bad']]))(key), undefined);
  } finally {
    if (prior === undefined) delete process.env.PYTHONPATH;
    else process.env.PYTHONPATH = prior;
  }
});

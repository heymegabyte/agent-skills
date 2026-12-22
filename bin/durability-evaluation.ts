#!/usr/bin/env -S node --experimental-strip-types

import assert from 'node:assert/strict';
import { issueConcurrentResponsibilityReceipt } from './documentation-learning-responsibilities.ts';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isCliEntrypoint } from './cli-entrypoint.ts';

import {
  admitMaintenanceInRun,
  claimRepositoryIntegrationWriterLease,
  completeTaskDispatch,
  createRunState,
  digest,
  dispatchReadyTaskInRun,
  registerDurableTask,
  resumeRunFromCheckpoint,
  type RunState,
} from './orchestration-run-state.ts';
import { recordGitIntegration } from './git-reconciliation.ts';
import { validateSchemaInstance } from './validate-schema-instance.ts';
import { verifyReleaseChain } from './theme-tools-release-chain.ts';

const GENERATED_AT = '2026-11-25T16:00:00.000Z';
const REPOSITORY = 'heymegabyte/agent-skills';
type Evidence = { evidenceId: string; digest: string; observation: string };
type Observation = {
  sequence: number;
  state: { disposition: string; stateDigest: string; checkpointRef: string; blockedEdges: string[] };
  ownership: { repository: string; activeOwner: string; waitingOwners: string[]; taskOwners: string[] };
  evidence: Evidence[];
  nextAction: { action: string; target: string; resumable: boolean };
};

function evidence(evidenceId: string, value: unknown, observation: string): Evidence {
  return { evidenceId, digest: digest(value), observation };
}

function checkpointRef(state: RunState): string {
  return state.checkpoints.at(-1)?.checkpointId ?? `controlled:${state.runId}`;
}

function taskInput(taskId: string, taskDigest: string, workerId: string, now: string) {
  return {
    taskId, taskDigest, workerId, centralOwner: 'integration-writer', objective: `Evaluate ${taskId}`,
    ownedPaths: [`tests/${taskId}.test.ts`], acceptance: [`node --test ${taskId}`],
    evidenceRefs: [`contract:${taskId}`], now,
  };
}

function interruptionResume() {
  const completedDigest = digest({ task: 'completed' });
  const readyDigest = digest({ task: 'ready' });
  let state = createRunState('eval-interruption', 'task-10.2');
  state = registerDurableTask(state, { taskId: 'completed', taskDigest: completedDigest, owner: 'worker-completed' }, '2026-11-25T15:00:00.000Z');
  state = registerDurableTask(state, { taskId: 'ready', taskDigest: readyDigest, owner: 'worker-ready' }, '2026-11-25T15:00:01.000Z');
  const dispatched = dispatchReadyTaskInRun(state, taskInput('completed', completedDigest, 'worker-completed', '2026-11-25T15:00:02.000Z'));
  const review = (kind: 'documentation' | 'learning') => issueConcurrentResponsibilityReceipt({
    kind, status: 'verified-no-change', targets: [kind === 'documentation' ? 'README.md' : 'project:simulation'],
    evidenceIds: ['simulation:' + kind], obsoleteGuidanceRemoved: [], rationale: 'Controlled replay fixture',
    sourceRevision: '3'.repeat(40), recordedAt: '2026-11-25T15:00:03.000Z',
  });
  state = completeTaskDispatch(dispatched.state, {
    responsibilityReceipts: { 'receipt:completed:docs': review('documentation'), 'receipt:completed:learning': review('learning') },
    dispatchId: dispatched.execution.dispatchId, workerId: 'worker-completed', receiptRef: 'receipt:completed:pass',
    documentationReceiptRef: 'receipt:completed:docs', learningReceiptRef: 'receipt:completed:learning',
    now: '2026-11-25T15:00:03.000Z',
  });
  const result = resumeRunFromCheckpoint(state, {
    expectedStateDigest: state.stateDigest, expectedCheckpointId: checkpointRef(state), now: '2026-11-25T15:00:10.000Z',
    stallAfterMs: 10_000, centralOwner: 'integration-writer', readyBriefs: [taskInput('ready', readyDigest, 'worker-ready', '2026-11-25T15:00:10.000Z')],
    blockedExternalEdges: ['release:@theme.tools/ui:published-version'],
  });
  const snapshot = { reused: result.reused, launched: result.launched, blocked: result.preservedBlocked };
  const running = result.state.dispatchExecutions.filter(item => item.status === 'running');
  assert.deepEqual(running.map(item => [item.taskId, item.workerId]), [['ready', 'worker-ready']]);
  assert.deepEqual(result.reused, ['receipt:completed:pass']);
  assert.deepEqual(result.launched, running.map(item => item.dispatchId));
  assert.deepEqual(result.preservedBlocked, ['release:@theme.tools/ui:published-version']);
  return scenario('interruption-resume', 'coordinator stops after one completed receipt and before the next ready dispatch', {
    sequence: 1,
    state: { disposition: 'resumed-ready-only', stateDigest: result.state.stateDigest, checkpointRef: checkpointRef(result.state), blockedEdges: result.preservedBlocked },
    ownership: { repository: REPOSITORY, activeOwner: 'worker-ready', waitingOwners: [], taskOwners: ['worker-completed', 'worker-ready'] },
    evidence: [evidence('resume-result', snapshot, 'completed receipt reused; only unfinished ready task launched; external release edge preserved')],
    nextAction: { action: 'await-running-dispatch-and-release-observation', target: result.launched[0]!, resumable: true },
  });
}

function duplicateDispatch() {
  const taskDigest = digest({ task: 'duplicate' });
  let state = registerDurableTask(createRunState('eval-duplicate', 'task-10.2'), { taskId: 'duplicate', taskDigest, owner: 'worker-a' }, '2026-11-25T15:10:00.000Z');
  const first = dispatchReadyTaskInRun(state, taskInput('duplicate', taskDigest, 'worker-a', '2026-11-25T15:10:01.000Z'));
  const second = dispatchReadyTaskInRun(first.state, taskInput('duplicate', taskDigest, 'worker-a', '2026-11-25T15:10:02.000Z'));
  state = second.state;
  assert.equal(first.launched, true);
  assert.equal(second.launched, false);
  assert.equal(second.disposition, 'existing-execution');
  assert.deepEqual(second.execution, first.execution);
  assert.deepEqual(state.dispatchExecutions, [first.execution]);
  return scenario('duplicate-dispatch', 'the same stable dispatch identity is delivered twice', {
    sequence: 1,
    state: { disposition: second.disposition, stateDigest: state.stateDigest, checkpointRef: checkpointRef(state), blockedEdges: [] },
    ownership: { repository: REPOSITORY, activeOwner: 'worker-a', waitingOwners: [], taskOwners: ['worker-a'] },
    evidence: [evidence('duplicate-dispatch-result', { first: first.disposition, second: second.disposition, executions: state.dispatchExecutions.length }, 'one execution exists and the duplicate returns the existing execution')],
    nextAction: { action: 'continue-existing-execution', target: second.execution.dispatchId, resumable: true },
  });
}

function competingWriters() {
  let state = createRunState('eval-writers', 'task-10.2');
  const first = claimRepositoryIntegrationWriterLease(state, { repository: REPOSITORY, claimantRunId: 'run-a', now: '2026-11-25T15:20:00.000Z', ttlMs: 60_000 });
  const second = claimRepositoryIntegrationWriterLease(first.state, { repository: REPOSITORY, claimantRunId: 'run-b', now: '2026-11-25T15:20:01.000Z', ttlMs: 60_000 });
  state = second.state;
  assert.equal(first.granted, true);
  assert.equal(second.granted, false);
  assert.equal(second.disposition, 'collision-waiting');
  assert.equal(second.lease.holderRunId, 'run-a');
  assert.deepEqual(state.integrationWriterLeases, [first.lease]);
  assert.equal(second.receipt.kind, 'collision');
  assert.equal(second.receipt.claimantRunId, 'run-b');
  assert.equal(second.receipt.leaseId, first.lease.leaseId);
  return scenario('competing-writers', 'a second run claims a repository with an unexpired writer lease', {
    sequence: 1,
    state: { disposition: second.disposition, stateDigest: state.stateDigest, checkpointRef: checkpointRef(state), blockedEdges: [`writer-lease:${REPOSITORY}:held-by:run-a`] },
    ownership: { repository: REPOSITORY, activeOwner: second.lease.holderRunId, waitingOwners: ['run-b'], taskOwners: [] },
    evidence: [evidence('writer-collision-receipt', second.receipt, 'run-a remains the sole writer and run-b has an attributable collision receipt')],
    nextAction: { action: 'wait-for-lease-release-or-expiry', target: second.lease.leaseId, resumable: true },
  });
}

async function blockedRelease() {
  const fixture = resolve(fileURLToPath(new URL('../fixtures/theme-tools-release/controlled-registry/scenario.json', import.meta.url)));
  const result = await verifyReleaseChain({ command: 'verify', scenario: fixture, evidenceLevel: 'source-only', json: true });
  const { receipt } = result;
  assert.equal(result.ok, false);
  assert.equal(receipt.state, 'blocked');
  assert.ok('pendingExternalEdge' in receipt);
  assert.deepEqual(receipt.pendingExternalEdge.missing, [
    'registry-publication', 'published-version-observation', 'consumer-manifest',
    'consumer-lockfile', 'consumer-behavior', 'consumer-commit',
  ]);
  return scenario('blocked-release', 'source validation exists but registry and consumer evidence are unavailable', {
    sequence: 1,
    state: { disposition: receipt.state, stateDigest: digest(receipt), checkpointRef: receipt.idempotencyKey, blockedEdges: [receipt.pendingExternalEdge.id] },
    ownership: { repository: receipt.package, activeOwner: 'release-verifier', waitingOwners: ['consumer-integration-writer'], taskOwners: ['release-verifier'] },
    evidence: [evidence('blocked-release-receipt', receipt, 'the exact release-to-consumer edge remains blocked and idempotently resumable')],
    nextAction: { action: 'observe-published-version-and-consumer-chain', target: receipt.pendingExternalEdge.resumableCommand, resumable: true },
  });
}

function remoteMainAdvance() {
  const testedTree = 'b'.repeat(40);
  const remoteCommit = 'c'.repeat(40);
  const result = recordGitIntegration({ testedTree, localCommit: testedTree, remoteCommit });
  assert.deepEqual(result, { complete: false, reason: 'remote-commit-mismatch' });
  return scenario('remote-main-advance', 'remote main advances after the integration tree is tested', {
    sequence: 1,
    state: { disposition: result.reason, stateDigest: digest({ testedTree, remoteCommit, result }), checkpointRef: `tested-tree:${testedTree}`, blockedEdges: [`remote-main:${remoteCommit}`] },
    ownership: { repository: REPOSITORY, activeOwner: 'integration-writer', waitingOwners: [], taskOwners: ['integration-writer'] },
    evidence: [evidence('remote-main-observation', { testedTree, remoteCommit, result }, 'remote commit differs from the exact tested local commit; delivery remains incomplete')],
    nextAction: { action: 'reconcile-current-main-and-rerun-invalidated-checks', target: remoteCommit, resumable: true },
  });
}

function maintenanceRecursion() {
  const initial = createRunState('eval-recursion', 'task-10.2');
  const first = admitMaintenanceInRun(initial, { kind: 'triad-sync', evidenceRevision: 'revision-a', triggerId: 'triad-sync:refresh', recursionDepth: 0 }, '2026-11-25T15:40:00.000Z');
  const repeated = admitMaintenanceInRun(first.state, { kind: 'triad-sync', evidenceRevision: 'revision-a', triggerId: 'triad-sync:refresh', recursionDepth: 1 }, '2026-11-25T15:40:01.000Z');
  assert.equal(first.admitted, true);
  assert.equal(repeated.admitted, false);
  assert.equal(repeated.reason, 'equivalent-trigger-covered');
  return scenario('maintenance-recursion', 'maintenance emits an equivalent trigger for the same evidence revision', {
    sequence: 1,
    state: { disposition: repeated.reason, stateDigest: repeated.state.stateDigest, checkpointRef: checkpointRef(repeated.state), blockedEdges: [] },
    ownership: { repository: REPOSITORY, activeOwner: 'maintenance-coordinator', waitingOwners: [], taskOwners: [] },
    evidence: [evidence('maintenance-admission', { admitted: repeated.admitted, reason: repeated.reason, maintenance: repeated.state.maintenance }, 'equivalent maintenance is suppressed without inventing a second run')],
    nextAction: { action: 'continue-unrelated-ready-work', target: 'scheduler:ready-queue', resumable: true },
  });
}

function scenario(scenarioId: string, fault: string, observation: Observation) {
  return { scenarioId, fault, status: 'pass' as const, observations: [observation] };
}

export async function buildDurabilityEvaluationReport() {
  const scenarios = [interruptionResume(), duplicateDispatch(), competingWriters(), await blockedRelease(), remoteMainAdvance(), maintenanceRecursion()];
  const unsigned = {
    schemaVersion: '1.0.0', taskId: '10.2', generatedAt: GENERATED_AT,
    evidenceStrength: 'controlled-deterministic-simulation', scenarios,
    summary: { total: scenarios.length, passed: scenarios.length, failed: 0, scenarioIds: scenarios.map((item) => item.scenarioId) },
  };
  return { ...unsigned, evaluationId: digest(unsigned) };
}

export async function verifyDurabilityEvaluationReport(report: unknown): Promise<void> {
  const schema = JSON.parse(readFileSync(new URL('../schemas/durability-evaluation-report.schema.json', import.meta.url), 'utf8'));
  assert.deepEqual(validateSchemaInstance(schema, report), [], 'Invalid durability report');
  assert.deepEqual(report, await buildDurabilityEvaluationReport(), 'Durability report differs from replay');
}

if (isCliEntrypoint(import.meta)) {
  process.stdout.write(`${JSON.stringify(await buildDurabilityEvaluationReport(), null, 2)}\n`);
}

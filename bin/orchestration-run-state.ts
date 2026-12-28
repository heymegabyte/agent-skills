import { isDeepStrictEqual } from 'node:util';
import { createHash, randomUUID } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { isRepositoryOwnedPath, ownedPathsOverlap } from './owned-paths.ts';
import { isRecordedInstant, validateSchemaInstance } from './validate-schema-instance.ts';

import { assertContextCheckpoint, type ContextCheckpoint } from './context-checkpoint.ts';
import { assertContextWorktree, captureContextWorktree } from './context-worktree.ts';
import type { AssumptionLedgerEntry } from './prompt-hydrator.ts';
import { planConcurrentResponsibilities, verifyResolvedResponsibilities, type ConcurrentResponsibilityReceipt, type ConcurrentResponsibilityPlan } from './documentation-learning-responsibilities.ts';
export { recordGitIntegration } from './git-reconciliation.ts';

export const RUN_PHASES = ['intake', 'estate-inventory', 'research', 'saturation-gate', 'independent-briefs', 'heterogeneous-conference', 'architecture-fixed-point', 'architect-assignment', 'openspec-compilation', 'contract-freeze', 'swarm-execution', 'integration', 'adversarial-verification', 'complete'] as const;
export type RunPhase = typeof RUN_PHASES[number];

export type DurableTaskStatus = 'pending' | 'running' | 'succeeded' | 'failed' | 'blocked';
export type DependencyReadiness = 'ready' | 'waiting' | 'blocked';
export interface DurableTaskState {
  taskId: string;
  taskDigest: string;
  dispatchId: string;
  owner: string;
  dependsOn: string[];
  dependencyReadiness: DependencyReadiness;
  status: DurableTaskStatus;
  evidenceRefs: string[];
}
export type MaintenanceKind = 'maintenance' | 'learning' | 'triad-sync' | 'improvement' | 'prompt-hook' | 'run';
export interface MaintenanceContext { kind: MaintenanceKind; evidenceRevision: string; triggerId: string; recursionDepth: number; coveredTriggerIds: string[] }
export type WriterLeaseStatus = 'active' | 'released' | 'recovered';
export interface IntegrationWriterLease {
  leaseId: string;
  repository: string;
  holderRunId: string;
  generation: number;
  acquiredAt: string;
  heartbeatAt: string;
  expiresAt: string;
  status: WriterLeaseStatus;
}
export type WriterLeaseReceiptKind = 'claim' | 'collision' | 'heartbeat' | 'release' | 'recovery';
export interface IntegrationWriterLeaseReceipt {
  receiptId: string;
  kind: WriterLeaseReceiptKind;
  repository: string;
  claimantRunId: string;
  holderRunId: string;
  leaseId: string;
  generation: number;
  recordedAt: string;
}
export interface WorkerBrief {
  dispatchId: string; taskId: string; taskDigest: string; objective: string; owner: string;
  ownedPaths: string[]; acceptance: string[]; evidenceRefs: string[];
  concurrentResponsibilities: ConcurrentResponsibilityPlan;
}
export interface DispatchExecution {
  dispatchId: string; taskId: string; taskDigest: string; workerId: string; attempt: number;
  status: 'running' | 'completed' | 'stalled' | 'failed'; brief: WorkerBrief;
  assignedAt: string; lastHeartbeatAt: string; completedReceiptRef?: string;
}
export interface ExternalDeliveryEdge {
  edgeId: string; sourceCommit: string; package: string; publishedVersion: string | null; consumer: string;
  status: 'blocked' | 'ready'; nextAction: 'observe-published-version' | 'verify-consumer-adoption'; resumable: true; evidenceRefs: string[];
}
export interface AtomicCheckpoint {
  checkpointId: string;
  context?: ContextCheckpoint;
  priorCheckpointId: string | null;
  action: string;
  phase: RunPhase;
  taskStateDigest: string;
  maintenanceDigest: string;
  evidenceRefs: string[];
  taskStates: DurableTaskState[];
  maintenance: MaintenanceContext;
  evidenceReferences: string[];
  integrationWriterLeases: IntegrationWriterLease[];
  integrationWriterLeaseReceipts: IntegrationWriterLeaseReceipt[];
  dispatchExecutions: DispatchExecution[];
  externalDeliveryEdges: ExternalDeliveryEdge[];
  recordedAt: string;
}

export interface PhaseReceipt { receiptId: string; runId: string; sequence: number; fromPhase: RunPhase; toPhase: RunPhase; priorStateDigest: string; inputDigest: string; stateDigest: string; recordedAt: string }
export interface RunState { schemaVersion: 1; runId: string; changeId: string; phase: RunPhase; sequence: number; stateDigest: string; receipts: PhaseReceipt[]; phaseEvidence: Partial<Record<RunPhase, { inputDigest: string; recordedAt: string }>>; assumptionLedger: AssumptionLedgerEntry[]; evidence: unknown[]; evidenceReferences: string[]; providerInvocations: unknown[]; architectAssignments: unknown[]; deliberations: unknown[]; taskGraph: { digest: string; nodes: unknown[] }; taskStates: DurableTaskState[]; checkpoints: AtomicCheckpoint[]; maintenance: MaintenanceContext; integrationWriterLeases: IntegrationWriterLease[]; integrationWriterLeaseReceipts: IntegrationWriterLeaseReceipt[]; dispatchExecutions: DispatchExecution[]; externalDeliveryEdges: ExternalDeliveryEdge[]; nodeExecutions: unknown[]; integrations: unknown[]; blockers: unknown[] }

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`;
  return JSON.stringify(value);
}

export function digest(value: unknown): string { return `sha256:${createHash('sha256').update(canonical(value)).digest('hex')}`; }
function statePayload(state: Omit<RunState, 'stateDigest'> | RunState): unknown {
  const { stateDigest: _stateDigest, ...rest } = state as RunState;
  return { ...rest, receipts: rest.receipts.map(({ stateDigest: _receiptStateDigest, ...receipt }) => receipt) };
}

export function createRunState(runId: string, changeId: string, assumptionLedger: AssumptionLedgerEntry[] = []): RunState {
  if (!runId.trim() || !changeId.trim()) throw new Error('runId and changeId are required');
  validateAssumptionLedger(assumptionLedger);
  const state = { schemaVersion: 1 as const, runId, changeId, phase: 'intake' as const, sequence: 0, receipts: [], phaseEvidence: {}, assumptionLedger: structuredClone(assumptionLedger), evidence: [], evidenceReferences: [], providerInvocations: [], architectAssignments: [], deliberations: [], taskGraph: { digest: digest([]), nodes: [] }, taskStates: [], checkpoints: [], maintenance: { kind: 'run' as const, evidenceRevision: changeId, triggerId: `run:${runId}`, recursionDepth: 0, coveredTriggerIds: [] }, integrationWriterLeases: [], integrationWriterLeaseReceipts: [], dispatchExecutions: [], externalDeliveryEdges: [], nodeExecutions: [], integrations: [], blockers: [] };
  return { ...state, stateDigest: digest(statePayload(state)) };
}

export function validateAssumptionLedger(entries: AssumptionLedgerEntry[]): void {
  for (const entry of entries) {
    if (!entry.id?.trim() || !entry.assumption?.trim() || !entry.basis?.trim() || !entry.consequence?.trim()) throw new Error('assumption ledger entries require identity, assumption, basis, and consequence');
    if (!Number.isFinite(entry.confidence) || entry.confidence < 0 || entry.confidence > 1) throw new Error(`invalid assumption confidence: ${entry.id}`);
    const mayProceed = entry.resolutionState === 'resolved'
      || (entry.resolutionState === 'accepted-for-progress' && entry.reversibility === 'reversible' && entry.confidence >= 0.7);
    if (entry.progressAllowed !== mayProceed) throw new Error(`assumption progress disposition is inconsistent: ${entry.id}`);
    if (!entry.evidenceIds.length) throw new Error(`assumption evidence is required: ${entry.id}`);
  }
}

export function assumptionsPermitProgress(entries: AssumptionLedgerEntry[]): boolean {
  validateAssumptionLedger(entries);
  return entries.every(entry => entry.progressAllowed);
}

export function verifyRunState(state: RunState): void {
  validateAssumptionLedger(state.assumptionLedger);
  verifyDurableState(state);
  if (digest(statePayload(state)) !== state.stateDigest) throw new Error('state digest mismatch');
  if (state.sequence !== state.receipts.length) throw new Error('receipt sequence mismatch');
  let prior = createRunState(state.runId, state.changeId, state.assumptionLedger);
  for (const receipt of state.receipts) {
    if (receipt.priorStateDigest !== prior.stateDigest) {
      const applicable = state.checkpoints.filter((item) => item.phase === prior.phase && Date.parse(item.recordedAt) <= Date.parse(receipt.recordedAt));
      const boundary = applicable.at(-1);
      if (boundary) {
        const checkpointIndex = state.checkpoints.findIndex((item) => item.checkpointId === boundary.checkpointId);
        const hydrated = {
          ...prior,
          taskStates: structuredClone(boundary.taskStates),
          maintenance: structuredClone(boundary.maintenance),
          evidenceReferences: [...boundary.evidenceReferences],
          integrationWriterLeases: structuredClone(boundary.integrationWriterLeases),
          integrationWriterLeaseReceipts: structuredClone(boundary.integrationWriterLeaseReceipts),
          dispatchExecutions: structuredClone(boundary.dispatchExecutions),
          externalDeliveryEdges: structuredClone(boundary.externalDeliveryEdges),
          checkpoints: structuredClone(state.checkpoints.slice(0, checkpointIndex + 1)),
        };
        prior = { ...hydrated, stateDigest: digest(statePayload(hydrated)) };
      }
    }
    if (receipt.runId !== state.runId || receipt.sequence !== prior.sequence + 1 || receipt.fromPhase !== prior.phase || receipt.priorStateDigest !== prior.stateDigest) throw new Error('invalid receipt chain');
    const expected = RUN_PHASES[RUN_PHASES.indexOf(prior.phase) + 1];
    if (receipt.toPhase !== expected) throw new Error('non-monotonic phase transition');
    const receiptPayload = { runId: receipt.runId, sequence: receipt.sequence, fromPhase: receipt.fromPhase, toPhase: receipt.toPhase, priorStateDigest: receipt.priorStateDigest, inputDigest: receipt.inputDigest, recordedAt: receipt.recordedAt };
    if (digest(receiptPayload) !== receipt.receiptId) throw new Error('receipt digest mismatch');
    const advanced = {
      ...prior,
      phase: receipt.toPhase,
      sequence: receipt.sequence,
      phaseEvidence: { ...prior.phaseEvidence, [receipt.toPhase]: { inputDigest: receipt.inputDigest, recordedAt: receipt.recordedAt } },
      receipts: [...prior.receipts, receipt],
      stateDigest: receipt.stateDigest,
    };
    if (digest(statePayload(advanced)) !== receipt.stateDigest) throw new Error('receipt state digest mismatch');
    prior = advanced;
  }
  if (digest(prior.phaseEvidence) !== digest(state.phaseEvidence)) throw new Error('phase evidence does not match receipt chain');
  if (prior.phase !== state.phase) throw new Error('phase does not match receipt chain');
}

function requireDigest(value: string, label: string): void {
  if (!/^sha256:[0-9a-f]{64}$/.test(value)) throw new Error(`${label} must be a SHA-256 digest`);
}

export function stableDispatchId(runId: string, taskId: string, taskDigest: string): string {
  if (!runId.trim() || !taskId.trim()) throw new Error('runId and taskId are required for dispatch identity');
  requireDigest(taskDigest, 'taskDigest');
  return digest({ runId, taskId, taskDigest });
}

// Kahn's algorithm considers known tasks only. A forward reference waits
// for its dependency to be registered before it can become ready.
function dependencyIndex(tasks: DurableTaskState[]): Map<string, DurableTaskState> {
  const index = new Map(tasks.map(task => [task.taskId, task]));
  if (index.size !== tasks.length) throw new Error('duplicate durable task identity');
  const dependents = new Map<string, string[]>();
  const remaining = new Map<string, number>();
  const ready: string[] = [];
  for (const task of tasks) {
    let count = 0;
    for (const id of task.dependsOn) {
      if (!id.trim()) throw new Error('empty task dependency');
      if (!index.has(id)) continue;
      const children = dependents.get(id) ?? [];
      children.push(task.taskId);
      dependents.set(id, children);
      count++;
    }
    if (count === 0) ready.push(task.taskId);
    remaining.set(task.taskId, count);
  }
  for (const id of ready) {
    for (const child of dependents.get(id) ?? []) {
      const count = remaining.get(child)! - 1;
      remaining.set(child, count);
      if (count === 0) ready.push(child);
    }
  }
  if (ready.length !== tasks.length) throw new Error('cyclic task dependencies');
  return index;
}

function readiness(task: DurableTaskState, tasks: ReadonlyMap<string, DurableTaskState>): DependencyReadiness {
  const dependencies = task.dependsOn.map(id => tasks.get(id));
  if (dependencies.some((dependency) => dependency?.status === 'failed' || dependency?.status === 'blocked')) return 'blocked';
  if (dependencies.some((dependency) => !dependency || dependency.status !== 'succeeded')) return 'waiting';
  return 'ready';
}

function withReadiness(tasks: DurableTaskState[]): DurableTaskState[] {
  const index = dependencyIndex(tasks);
  return tasks.map((task) => ({ ...task, dependencyReadiness: readiness(task, index) }));
}

function checkpoint(state: RunState, action: string, recordedAt: string, evidenceRefs: string[], context?: ContextCheckpoint): RunState {
  leaseTimestamp(recordedAt, 'checkpoint time');
  if (evidenceRefs.some(ref => !ref.trim())) throw new Error('empty evidence reference');
  const priorCheckpointId = state.checkpoints.at(-1)?.checkpointId ?? null;
  const payload = {
    priorCheckpointId,
    ...(context ? { context: structuredClone(context) } : {}),
    action,
    phase: state.phase,
    taskStateDigest: digest(state.taskStates),
    maintenanceDigest: digest(state.maintenance),
    evidenceRefs: [...evidenceRefs],
    taskStates: structuredClone(state.taskStates),
    maintenance: structuredClone(state.maintenance),
    evidenceReferences: [...state.evidenceReferences],
    integrationWriterLeases: structuredClone(state.integrationWriterLeases),
    integrationWriterLeaseReceipts: structuredClone(state.integrationWriterLeaseReceipts),
    dispatchExecutions: structuredClone(state.dispatchExecutions),
    externalDeliveryEdges: structuredClone(state.externalDeliveryEdges),
    recordedAt,
  };
  const next = { ...state, checkpoints: [...state.checkpoints, { ...payload, checkpointId: digest(payload) }] };
  return { ...next, stateDigest: digest(statePayload(next)) };
}

function externalDeliveryEdgeId(input: { sourceCommit: string; package: string; consumer: string }): string {
  return digest({ edge: 'release-to-consumer', sourceCommit: input.sourceCommit, package: input.package, consumer: input.consumer });
}

export function recordExternalDeliveryEdgeInRun(state: RunState, input: { sourceCommit: string; package: string; publishedVersion: string | null; consumer: string; evidenceRefs?: string[]; recordedAt?: string }, expectedStateDigest = state.stateDigest): { state: RunState; edge: ExternalDeliveryEdge; disposition: 'recorded' | 'existing' } {
  verifyRunState(state);
  if (expectedStateDigest !== state.stateDigest) throw new Error('stale state transition');
  if (!/^[a-f0-9]{40}$/.test(input.sourceCommit) || !input.package.trim() || !input.consumer.trim()) throw new Error('external delivery edge requires exact source commit, package, and consumer');
  if (input.publishedVersion !== null && !input.publishedVersion?.trim()) throw new Error('published version must be nonblank or null');
  const edgeId = externalDeliveryEdgeId(input);
  const expected: ExternalDeliveryEdge = { edgeId, sourceCommit: input.sourceCommit, package: input.package, publishedVersion: input.publishedVersion, consumer: input.consumer, status: input.publishedVersion ? 'ready' : 'blocked', nextAction: input.publishedVersion ? 'verify-consumer-adoption' : 'observe-published-version', resumable: true, evidenceRefs: [...new Set(input.evidenceRefs ?? [])] };
  const existing = state.externalDeliveryEdges.find((edge) => edge.edgeId === edgeId);
  if (existing) {
    if (existing.publishedVersion !== expected.publishedVersion) throw new Error('external delivery edge update requires an explicit evidence-bearing transition');
    return { state, edge: existing, disposition: 'existing' };
  }
  const next = { ...state, externalDeliveryEdges: [...state.externalDeliveryEdges, expected], evidenceReferences: [...new Set([...state.evidenceReferences, ...expected.evidenceRefs])] };
  const checked = checkpoint({ ...next, stateDigest: digest(statePayload(next)) }, `external-delivery-edge:${edgeId}`, input.recordedAt ?? new Date().toISOString(), expected.evidenceRefs);
  return { state: checked, edge: expected, disposition: 'recorded' };
}

export function recordExternalDeliveryEdge(input: { sourceCommit: string; package: string; publishedVersion: string | null; consumer: string }): { status: 'blocked' | 'ready'; nextAction: 'observe-published-version' | 'verify-consumer-adoption'; resumable: true } {
  const state = createRunState(`external-edge:${digest(input).slice(-12)}`, 'controlled-external-delivery');
  const { edge } = recordExternalDeliveryEdgeInRun(state, { ...input, recordedAt: '1970-01-01T00:00:00.000Z' });
  return { status: edge.status, nextAction: edge.nextAction, resumable: edge.resumable };
}

export function registerDurableTask(
  state: RunState,
  input: { taskId: string; taskDigest: string; owner: string; dependsOn?: string[]; evidenceRefs?: string[] },
  recordedAt = new Date().toISOString(),
  expectedStateDigest = state.stateDigest,
): RunState {
  verifyRunState(state);
  if (expectedStateDigest !== state.stateDigest) throw new Error('stale state transition');
  if (!input.taskId.trim() || !input.owner.trim()) throw new Error('task identity and owner are required');
  requireDigest(input.taskDigest, 'taskDigest');
  if (state.taskStates.some((task) => task.taskId === input.taskId)) throw new Error(`duplicate task identity: ${input.taskId}`);
  const dependsOn = [...new Set(input.dependsOn ?? [])];
  if (dependsOn.includes(input.taskId)) throw new Error('task cannot depend on itself');
  const evidenceRefs = [...new Set(input.evidenceRefs ?? [])];
  const task: DurableTaskState = {
    taskId: input.taskId,
    taskDigest: input.taskDigest,
    dispatchId: stableDispatchId(state.runId, input.taskId, input.taskDigest),
    owner: input.owner,
    dependsOn,
    dependencyReadiness: 'waiting',
    status: 'pending',
    evidenceRefs,
  };
  const tasks = withReadiness([...state.taskStates, task]);
  const next = { ...state, taskStates: tasks, evidenceReferences: [...new Set([...state.evidenceReferences, ...evidenceRefs])] };
  return checkpoint({ ...next, stateDigest: digest(statePayload(next)) }, `register-task:${input.taskId}`, recordedAt, evidenceRefs);
}

const TASK_TRANSITIONS: Record<DurableTaskStatus, DurableTaskStatus[]> = {
  pending: ['running', 'blocked'],
  running: ['succeeded', 'failed', 'blocked'],
  succeeded: [],
  failed: [],
  blocked: [],
};

export function transitionDurableTask(
  state: RunState,
  taskId: string,
  status: DurableTaskStatus,
  evidenceRefs: string[] = [],
  recordedAt = new Date().toISOString(),
  expectedStateDigest = state.stateDigest,
): RunState {
  verifyRunState(state);
  if (expectedStateDigest !== state.stateDigest) throw new Error('stale state transition');
  const current = state.taskStates.find((task) => task.taskId === taskId);
  if (!current) throw new Error(`unknown task: ${taskId}`);
  if (state.dispatchExecutions.some(item => item.taskId === taskId && item.status === 'running')) {
    throw new Error('Use the managed dispatch completion or reassignment path');
  }
  if (!TASK_TRANSITIONS[current.status].includes(status)) throw new Error(`invalid task transition: ${current.status} -> ${status}`);
  if (status === 'running' && current.dependencyReadiness !== 'ready') throw new Error(`task dependencies are not ready: ${taskId}`);
  const refs = [...new Set(evidenceRefs)];
  if (status === 'succeeded' && refs.length === 0) throw new Error('succeeded task requires evidence references');
  const tasks = withReadiness(state.taskStates.map((task) => task.taskId === taskId
    ? { ...task, status, evidenceRefs: [...new Set([...task.evidenceRefs, ...refs])] }
    : task));
  const next = { ...state, taskStates: tasks, evidenceReferences: [...new Set([...state.evidenceReferences, ...refs])] };
  return checkpoint({ ...next, stateDigest: digest(statePayload(next)) }, `task-transition:${taskId}:${status}`, recordedAt, refs);
}

export function setMaintenanceContext(
  state: RunState,
  maintenance: Omit<MaintenanceContext, 'kind' | 'evidenceRevision'> & Partial<Pick<MaintenanceContext, 'kind' | 'evidenceRevision'>>,
  recordedAt = new Date().toISOString(),
  expectedStateDigest = state.stateDigest,
): RunState {
  verifyRunState(state);
  if (expectedStateDigest !== state.stateDigest) throw new Error('stale state transition');
  if (!maintenance.triggerId.trim()) throw new Error('maintenance trigger identity is required');
  if (!Number.isInteger(maintenance.recursionDepth) || maintenance.recursionDepth < 0) throw new Error('maintenance recursion depth must be a non-negative integer');
  const inferredKind = maintenance.triggerId.split(':', 1)[0] as MaintenanceKind;
  const kind = maintenance.kind ?? (['maintenance', 'learning', 'triad-sync', 'improvement', 'prompt-hook'].includes(inferredKind) ? inferredKind : 'maintenance');
  const evidenceRevision = maintenance.evidenceRevision?.trim() || (maintenance.triggerId.includes(':') ? maintenance.triggerId.slice(maintenance.triggerId.indexOf(':') + 1) : 'unversioned');
  const normalized: MaintenanceContext = { ...maintenance, kind, evidenceRevision, coveredTriggerIds: [...new Set(maintenance.coveredTriggerIds)] };
  const next = { ...state, maintenance: normalized };
  return checkpoint({ ...next, stateDigest: digest(statePayload(next)) }, `maintenance:${normalized.triggerId}`, recordedAt, []);
}

export function admitMaintenanceInRun(state: RunState, input: { kind: Exclude<MaintenanceKind, 'run'>; evidenceRevision: string; triggerId: string; recursionDepth: number; seenTriggerIds?: string[] }, recordedAt = new Date().toISOString()): { state: RunState; admitted: boolean; reason: 'admitted' | 'equivalent-trigger-covered' | 'recursion-depth-exceeded' } {
  verifyRunState(state);
  if (!input.triggerId.trim() || !input.evidenceRevision.trim()) throw new Error('maintenance trigger and evidence revision are required');
  const identity = `${input.kind}@${input.evidenceRevision}#${input.triggerId}`;
  const seen = new Set([...(input.seenTriggerIds ?? []), ...state.maintenance.coveredTriggerIds]);
  if (input.recursionDepth > 4) return { state, admitted: false, reason: 'recursion-depth-exceeded' };
  if (seen.has(identity) || seen.has(input.triggerId)) {
    const suppressed = setMaintenanceContext(state, { kind: input.kind, evidenceRevision: input.evidenceRevision, triggerId: input.triggerId, recursionDepth: input.recursionDepth, coveredTriggerIds: [...seen, identity] }, recordedAt);
    return { state: suppressed, admitted: false, reason: 'equivalent-trigger-covered' };
  }
  const admitted = setMaintenanceContext(state, { kind: input.kind, evidenceRevision: input.evidenceRevision, triggerId: input.triggerId, recursionDepth: input.recursionDepth, coveredTriggerIds: [...seen, identity] }, recordedAt);
  return { state: admitted, admitted: true, reason: 'admitted' };
}

export function admitMaintenanceTrigger(input: { triggerId: string; recursionDepth: number; seenTriggerIds: string[]; kind?: Exclude<MaintenanceKind, 'run'>; evidenceRevision?: string }): { admitted: boolean; reason: string } {
  if (!Number.isSafeInteger(input.recursionDepth) || input.recursionDepth < 0) throw new Error('invalid maintenance recursion depth');
  if (!input.triggerId.trim()) throw new Error('maintenance trigger identity is required');
  const kind = input.kind ?? ((input.triggerId.split(':', 1)[0] || 'maintenance') as Exclude<MaintenanceKind, 'run'>);
  const evidenceRevision = input.evidenceRevision ?? (input.triggerId.includes(':') ? input.triggerId.slice(input.triggerId.indexOf(':') + 1) : 'unversioned');
  const identity = `${kind}@${evidenceRevision}#${input.triggerId}`;
  if (input.recursionDepth > 4) return { admitted: false, reason: 'recursion-depth-exceeded' };
  if (input.seenTriggerIds.includes(input.triggerId) || input.seenTriggerIds.includes(identity)) return { admitted: false, reason: 'equivalent-trigger-covered' };
  return { admitted: true, reason: 'admitted' };
}

function leaseTimestamp(value: string, label: string): number {
  const parsed = Date.parse(value);
  if (!isRecordedInstant(value)) throw new Error(`${label} must be an ISO date-time`);
  return parsed;
}

function writerLeaseId(repository: string, holderRunId: string, generation: number, acquiredAt: string): string {
  return digest({ repository, holderRunId, generation, acquiredAt });
}

function writerLeaseReceipt(input: Omit<IntegrationWriterLeaseReceipt, 'receiptId'>): IntegrationWriterLeaseReceipt {
  return { ...input, receiptId: digest(input) };
}

type WriterSnapshot = Pick<RunState, 'integrationWriterLeases' | 'integrationWriterLeaseReceipts'>;
interface WriterEvent {
  kind: 'claim' | 'heartbeat' | 'release';
  repository: string;
  actor: string;
  now: string;
  ttlMs?: number;
  leaseId?: string;
}

function writerExpiry(now: number, ttlMs: number | undefined): string {
  if (!ttlMs || !Number.isSafeInteger(ttlMs) || ttlMs <= 0) throw new Error('lease ttl must be a positive integer');
  const end = new Date(now + ttlMs);
  if (!Number.isFinite(end.getTime()) || !isRecordedInstant(end.toISOString())) throw new Error('invalid lease expiry');
  return end.toISOString();
}

// Only this transition computes lease changes. Replay never calls save or creates checkpoints.
function writerStep(snapshot: WriterSnapshot, event: WriterEvent) {
  const { repository, actor, now, kind } = event;
  if (!repository || !actor || actor !== actor.trim() || repository !== repository.trim()) {
    throw new Error('lease repository and claimant are required without surrounding whitespace');
  }
  const time = leaseTimestamp(now, 'lease event time');
  const leases = snapshot.integrationWriterLeases;
  const receipts = snapshot.integrationWriterLeaseReceipts;
  const latest = receipts.findLast(item => item.repository === repository);
  if (latest && time < Date.parse(latest.recordedAt)) throw new Error('lease operation predates prior event');
  const prior = leases.findLast(item => item.repository === repository);
  const active = prior?.status === 'active' ? prior : undefined;
  const expired = active && time >= Date.parse(active.expiresAt);
  const receiptFor = (type: WriterLeaseReceiptKind, lease: IntegrationWriterLease) =>
    writerLeaseReceipt({ kind: type, repository, claimantRunId: actor, holderRunId: lease.holderRunId,
      leaseId: lease.leaseId, generation: lease.generation, recordedAt: now });
  const replace = (updated: IntegrationWriterLease) => leases.map(item => item === active ? updated : item);
  const change = (next: IntegrationWriterLease[], additions: IntegrationWriterLeaseReceipt[]) => ({
    integrationWriterLeases: next, integrationWriterLeaseReceipts: [...receipts, ...additions],
  });

  if (kind === 'claim') {
    const expiresAt = writerExpiry(time, event.ttlMs);
    if (active && !expired) {
      if (active.holderRunId === actor) {
        const receipt = receipts.findLast(item => item.leaseId === active.leaseId &&
          (item.kind === 'claim' || item.kind === 'heartbeat'));
        if (!receipt) throw new Error('missing integration writer lease receipt');
        return { snapshot, lease: active, receipt, disposition: 'existing-holder' as const };
      }
      const receipt = receiptFor('collision', active);
      return { snapshot: change(leases, [receipt]), lease: active, receipt, disposition: 'collision-waiting' as const };
    }
    const generation = (prior?.generation ?? 0) + 1;
    const lease: IntegrationWriterLease = {
      leaseId: writerLeaseId(repository, actor, generation, now), repository, holderRunId: actor, generation,
      acquiredAt: now, heartbeatAt: now, expiresAt, status: 'active',
    };
    const receipt = receiptFor('claim', lease);
    const history = active ? replace({ ...active, status: 'recovered' }) : leases;
    const additions = active ? [receiptFor('recovery', active), receipt] : [receipt];
    return { snapshot: change([...history, lease], additions), lease, receipt,
      disposition: active ? 'recovered-expired' as const : 'granted' as const };
  }

  if (!active || active.holderRunId !== actor) throw new Error('integration writer lease is not held by claimant');
  const reusedHolder = leases.some(item => item !== active && item.repository === repository && item.holderRunId === actor);
  if ((reusedHolder || event.leaseId !== undefined) && event.leaseId !== active.leaseId) {
    throw new Error('current integration writer lease ID required');
  }
  if (kind === 'heartbeat' && expired) throw new Error('integration writer lease has expired');
  const lease: IntegrationWriterLease = kind === 'heartbeat'
    ? { ...active, heartbeatAt: now, expiresAt: writerExpiry(time, event.ttlMs) }
    : { ...active, status: 'released' };
  const receipt = receiptFor(kind, active);
  return { snapshot: change(replace(lease), [receipt]), lease, receipt, disposition: kind };
}

function writerAction(receipt: IntegrationWriterLeaseReceipt): string {
  return `writer-${receipt.kind}:${receipt.repository}:${receipt.claimantRunId}`;
}

function applyWriterEvent(state: RunState, event: WriterEvent, expectedStateDigest: string) {
  verifyRunState(state);
  if (expectedStateDigest !== state.stateDigest) throw new Error('stale state transition');
  const { snapshot, receipt, lease, disposition } = writerStep(state, event);
  const next = snapshot === state ? state :
    checkpoint({ ...state, ...snapshot }, writerAction(receipt), event.now, []);
  return { state: next, receipt, lease, disposition };
}

export interface WriterLeaseMutationResult {
  state: RunState;
  granted: boolean;
  disposition: 'granted' | 'existing-holder' | 'collision-waiting' | 'recovered-expired';
  lease: IntegrationWriterLease;
  receipt: IntegrationWriterLeaseReceipt;
}

export function claimRepositoryIntegrationWriterLease(
  state: RunState,
  input: { repository: string; claimantRunId: string; now: string; ttlMs: number },
  expectedStateDigest = state.stateDigest,
): WriterLeaseMutationResult {
  const { state: next, receipt, lease, disposition } = applyWriterEvent(state,
    { ...input, actor: input.claimantRunId, kind: 'claim' }, expectedStateDigest);
  if (disposition === 'heartbeat' || disposition === 'release') throw new Error('unexpected lease claim result');
  return { state: next, granted: disposition !== 'collision-waiting', disposition, lease, receipt };
}

export function heartbeatRepositoryIntegrationWriterLease(
  state: RunState,
  input: { repository: string; holderRunId: string; leaseId?: string; now: string; ttlMs: number },
  expectedStateDigest = state.stateDigest,
): RunState {
  return applyWriterEvent(state, { ...input, actor: input.holderRunId, kind: 'heartbeat' }, expectedStateDigest).state;
}

export function releaseRepositoryIntegrationWriterLease(
  state: RunState,
  input: { repository: string; holderRunId: string; leaseId?: string; now: string },
  expectedStateDigest = state.stateDigest,
): RunState {
  return applyWriterEvent(state, { ...input, actor: input.holderRunId, kind: 'release' }, expectedStateDigest).state;
}

export function claimIntegrationWriterLease(input: { repository: string; claimants: string[]; now: string }): { granted: number; waiting: number; collisionReceipt: IntegrationWriterLeaseReceipt | null } {
  let state = createRunState(`lease-fixture:${digest(input).slice(-12)}`, 'controlled-competing-writers');
  let granted = 0;
  let waiting = 0;
  let collisionReceipt: IntegrationWriterLeaseReceipt | null = null;
  for (const claimantRunId of input.claimants) {
    const result = claimRepositoryIntegrationWriterLease(state, { repository: input.repository, claimantRunId, now: input.now, ttlMs: 60_000 });
    state = result.state;
    if (result.granted && result.disposition !== 'existing-holder') granted += 1;
    if (!result.granted) { waiting += 1; collisionReceipt = result.receipt; }
  }
  return { granted, waiting, collisionReceipt };
}

// A reservation is shared by direct saves and read-modify-write operations.
// Keep the sidecar inode stable so a waiting process locks the same file.
function withReservation<T>(path: string, operation: () => T): T {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const lockPath = `${path}.writer.sqlite`;
  try {
    closeSync(openSync(lockPath, 'wx', 0o600));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  const info = lstatSync(lockPath);
  if (!info.isFile() || info.nlink !== 1 || (info.mode & 0o777) !== 0o600) throw new Error('invalid run writer reservation');
  const sqlite = process.getBuiltinModule('node:sqlite');
  if (!sqlite) throw new Error('run persistence requires node:sqlite');
  const lock = new sqlite.DatabaseSync(lockPath, { timeout: 1000 });
  try {
    lock.exec('BEGIN IMMEDIATE');
    if (existsSync(`${path}.writer-lease.lock`)) throw new Error('legacy integration writer state lock is already held');
    const target = lstatSync(path, { throwIfNoEntry: false });
    if (target && (!target.isFile() || target.nlink !== 1)) throw new Error('run path requires a regular file with one link');
    return operation();
  } finally {
    lock.close();
  }
}

function withRunStateLock<T>(path: string, mutation: (state: RunState) => { state: RunState; result: T }): T {
  return withReservation(path, () => {
    const current = loadRunState(path);
    const mutated = mutation(current);
    publishRunState(path, mutated.state, current);
    return mutated.result;
  });
}

export function claimRepositoryIntegrationWriterLeaseAtPath(path: string, input: { repository: string; claimantRunId: string; now: string; ttlMs: number }): WriterLeaseMutationResult {
  return withRunStateLock(path, (state) => {
    const result = claimRepositoryIntegrationWriterLease(state, input);
    return { state: result.state, result };
  });
}

export function heartbeatRepositoryIntegrationWriterLeaseAtPath(path: string, input: { repository: string; holderRunId: string; leaseId?: string; now: string; ttlMs: number }): RunState {
  return withRunStateLock(path, (state) => {
    const next = heartbeatRepositoryIntegrationWriterLease(state, input);
    return { state: next, result: next };
  });
}

export function releaseRepositoryIntegrationWriterLeaseAtPath(path: string, input: { repository: string; holderRunId: string; leaseId?: string; now: string }): RunState {
  return withRunStateLock(path, (state) => {
    const next = releaseRepositoryIntegrationWriterLease(state, input);
    return { state: next, result: next };
  });
}

const CENTRAL_PATH_PATTERNS = [
  /(^|\/)schemas\//, /(^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?)$/,
  /(^|\/)\.changeset\//, /(^|\/)releases?\//, /(^|\/)release(?:\.|-|\/)/, /(^|\/)\.github\/workflows\//,
];
export function requiresCentralOwnership(path: string): boolean { return CENTRAL_PATH_PATTERNS.some((pattern) => pattern.test(path)); }

export interface DispatchMutationResult { state: RunState; launched: boolean; disposition: 'launched' | 'existing-execution' | 'completed-receipt-reused'; execution: DispatchExecution }
export interface ReadyTaskDispatchInput {
  taskId: string; taskDigest: string; workerId: string; centralOwner: string; objective: string;
  ownedPaths: string[]; acceptance: string[]; evidenceRefs?: string[]; now: string; maxBriefBytes?: number;
  behavioralChange?: boolean; documentationPaths?: string[]; learningScope?: string;
}

class DispatchOwnershipCollision extends Error {}

function assertDispatchOwnership(brief: WorkerBrief, executions: readonly DispatchExecution[]): void {
  if (!Array.isArray(brief.ownedPaths) || !brief.ownedPaths.length || !brief.ownedPaths.every(isRepositoryOwnedPath)) {
    throw new Error('worker brief requires safe repository owned paths');
  }
  const conflict = executions.find(other => other.status === 'running' &&
    ownedPathsOverlap(other.brief.ownedPaths, brief.ownedPaths));
  if (conflict) throw new DispatchOwnershipCollision(`Parallel ownership collision: ${conflict.taskId} and ${brief.taskId}`);
}

export function dispatchReadyTaskInRun(state: RunState, input: ReadyTaskDispatchInput, expectedStateDigest = state.stateDigest): DispatchMutationResult {
  verifyRunState(state);
  if (expectedStateDigest !== state.stateDigest) throw new Error('stale state transition');
  leaseTimestamp(input.now, 'dispatch time');
  const task = state.taskStates.find((candidate) => candidate.taskId === input.taskId);
  if (!task || task.taskDigest !== input.taskDigest) throw new Error('dispatch task identity or digest mismatch');
  const existing = [...state.dispatchExecutions].reverse().find((execution) => execution.dispatchId === task.dispatchId);
  if (existing?.status === 'completed') return { state, launched: false, disposition: 'completed-receipt-reused', execution: existing };
  if (existing?.status === 'running') return { state, launched: false, disposition: 'existing-execution', execution: existing };
  if (!input.workerId.trim()) throw new Error('dispatch worker is required');
  if (task.status !== 'pending' || task.dependencyReadiness !== 'ready') throw new Error('task is not ready for dispatch');
  if (input.ownedPaths.some(requiresCentralOwnership) && input.workerId !== input.centralOwner) throw new Error('central integration owner is required for shared schema, lockfile, workflow, or release paths');
  const brief: WorkerBrief = { dispatchId: task.dispatchId, taskId: task.taskId, taskDigest: task.taskDigest, objective: input.objective.trim(), owner: task.owner, ownedPaths: [...new Set(input.ownedPaths)], acceptance: [...input.acceptance], evidenceRefs: [...new Set(input.evidenceRefs ?? [])], concurrentResponsibilities: planConcurrentResponsibilities({ affectedPaths: input.ownedPaths, behavioralChange: input.behavioralChange, documentationPaths: input.documentationPaths, learningScope: input.learningScope }) };
  if (!brief.objective || !brief.ownedPaths.length || !brief.acceptance.length
    || [...brief.ownedPaths, ...brief.acceptance, ...brief.evidenceRefs].some(item => !item.trim())) throw new Error('bounded worker brief requires objective, owned paths, and acceptance');
  const limit = input.maxBriefBytes ?? 16_384;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 16_384 || Buffer.byteLength(JSON.stringify(brief)) > limit) throw new Error('worker brief exceeds configured byte bound');
  assertDispatchOwnership(brief, state.dispatchExecutions);
  const attempt = Math.max(0, ...state.dispatchExecutions.filter((execution) => execution.dispatchId === task.dispatchId).map((execution) => execution.attempt)) + 1;
  const execution: DispatchExecution = { dispatchId: task.dispatchId, taskId: task.taskId, taskDigest: task.taskDigest, workerId: input.workerId, attempt, status: 'running', brief, assignedAt: input.now, lastHeartbeatAt: input.now };
  const tasks = withReadiness(state.taskStates.map((candidate) => candidate.taskId === task.taskId ? { ...candidate, status: 'running' as const } : candidate));
  const next = { ...state, taskStates: tasks, dispatchExecutions: [...state.dispatchExecutions, execution] };
  const checked = checkpoint({ ...next, stateDigest: digest(statePayload(next)) }, `dispatch:${task.dispatchId}:${attempt}`, input.now, brief.evidenceRefs);
  return { state: checked, launched: true, disposition: 'launched', execution };
}

export function completeTaskDispatch(state: RunState, input: { dispatchId: string; workerId: string; attempt?: number; receiptRef: string; documentationReceiptRef?: string; learningReceiptRef?: string; responsibilityReceipts?: Readonly<Record<string, ConcurrentResponsibilityReceipt>>; now: string }, expectedStateDigest = state.stateDigest): RunState {
  verifyRunState(state);
  if (expectedStateDigest !== state.stateDigest) throw new Error('stale state transition');
  if (!input.receiptRef.trim()) throw new Error('completed dispatch requires a receipt reference');
  const index = state.dispatchExecutions.findLastIndex((execution) => execution.dispatchId === input.dispatchId);
  const current = state.dispatchExecutions[index];
  if (!current || current.status !== 'running' || current.workerId !== input.workerId) throw new Error('running dispatch is not held by worker');
  // Only the initial assignment can accept a legacy report without an attempt.
  if (input.attempt !== current.attempt && !(current.attempt === 1 && input.attempt === undefined)) {
    throw new Error('completion requires the current dispatch attempt');
  }
  if (leaseTimestamp(input.now, 'completion time') < Date.parse(current.lastHeartbeatAt)) throw new Error('completion predates dispatch heartbeat');
  verifyResolvedResponsibilities(current.brief.concurrentResponsibilities, input);
  const executions = state.dispatchExecutions.map((execution, candidate) => candidate === index ? { ...execution, status: 'completed' as const, completedReceiptRef: input.receiptRef, lastHeartbeatAt: input.now } : execution);
  const completionRefs = [input.receiptRef, input.documentationReceiptRef, input.learningReceiptRef].filter((item): item is string => Boolean(item));
  const tasks = withReadiness(state.taskStates.map((task) => task.taskId === current.taskId ? { ...task, status: 'succeeded' as const, evidenceRefs: [...new Set([...task.evidenceRefs, ...completionRefs])] } : task));
  const next = { ...state, dispatchExecutions: executions, taskStates: tasks, evidenceReferences: [...new Set([...state.evidenceReferences, ...completionRefs])] };
  return checkpoint({ ...next, stateDigest: digest(statePayload(next)) }, `dispatch-complete:${input.dispatchId}`, input.now, completionRefs);
}

function assertStallThreshold(ms: number): void {
  if (!Number.isSafeInteger(ms) || ms <= 0) throw new Error('stall threshold must be a positive safe integer');
}

export function reassignStalledTaskDispatch(state: RunState, input: { dispatchId: string; newWorkerId: string; centralOwner: string; now: string; stallAfterMs: number }, expectedStateDigest = state.stateDigest): DispatchMutationResult {
  verifyRunState(state);
  if (expectedStateDigest !== state.stateDigest) throw new Error('stale state transition');
  const nowMs = leaseTimestamp(input.now, 'reassignment time');
  const index = state.dispatchExecutions.findLastIndex((execution) => execution.dispatchId === input.dispatchId);
  const current = state.dispatchExecutions[index];
  if (!current || current.status !== 'running') throw new Error('running dispatch is required for reassignment');
  assertStallThreshold(input.stallAfterMs);
  if (nowMs - Date.parse(current.lastHeartbeatAt) < input.stallAfterMs) throw new Error('dispatch is not stalled');
  if (current.brief.ownedPaths.some(requiresCentralOwnership) && input.newWorkerId !== input.centralOwner) throw new Error('central integration owner is required for reassignment');
  if (!input.newWorkerId.trim()) throw new Error('reassignment worker is required');
  const stalled = state.dispatchExecutions.map((execution, candidate) => candidate === index ? { ...execution, status: 'stalled' as const } : execution);
  const execution: DispatchExecution = { ...current, workerId: input.newWorkerId, attempt: current.attempt + 1, status: 'running', assignedAt: input.now, lastHeartbeatAt: input.now };
  const next = { ...state, dispatchExecutions: [...stalled, execution] };
  return { state: checkpoint({ ...next, stateDigest: digest(statePayload(next)) }, `dispatch-reassign:${input.dispatchId}:${execution.attempt}`, input.now, []), launched: true, disposition: 'launched', execution };
}

const CONTROLLED_DISPATCHES = new Set<string>();
export function dispatchReadyTask(input: { runId: string; taskId: string; taskDigest: string }): { launched: boolean; disposition: 'launched' | 'existing-execution' } {
  const dispatchId = stableDispatchId(input.runId, input.taskId, input.taskDigest);
  if (CONTROLLED_DISPATCHES.has(dispatchId)) return { launched: false, disposition: 'existing-execution' };
  CONTROLLED_DISPATCHES.add(dispatchId);
  return { launched: true, disposition: 'launched' };
}

export interface ExactResumeResult {
  state: RunState;
  reused: string[];
  launched: string[];
  inFlight: string[];
  preservedBlocked: string[];
  restoredLeases: string[];
  recoverableLeases: string[];
}

export function recordContextCheckpoint(state: RunState, context: ContextCheckpoint, recordedAt: string): RunState {
  verifyRunState(state);
  assertContextCheckpoint(context, recordedAt);
  if (!state.taskStates.some((task) => task.taskId === context.taskId)) throw new Error('Unknown context checkpoint task');
  return checkpoint(state, 'context-checkpoint', recordedAt, context.evidence.map((item) => item.reference), context);
}

interface ResumeContextScope {
  repoId: string;
  checkout: string;
  policyVersion: string;
  resolveEvidence?: (reference: string) => Uint8Array | undefined;
}

function verifyContextEvidence(context: ContextCheckpoint, scope: ResumeContextScope): void {
  for (const evidence of context.evidence) {
    const bytes = scope.resolveEvidence?.(evidence.reference);
    if (bytes === undefined) throw new Error(`Context evidence unavailable: ${evidence.reference}`);
    if (createHash('sha256').update(bytes).digest('hex') !== evidence.sha256) {
      throw new Error(`Context evidence digest mismatch: ${evidence.reference}`);
    }
  }
}

export function rebindContextCheckpoint(state: RunState, input: {
  taskId: string;
  expectedCheckpointId: string;
  destination: ResumeContextScope;
  recordedAt: string;
}): RunState {
  verifyRunState(state);
  if (state.checkpoints.at(-1)?.checkpointId !== input.expectedCheckpointId) {
    throw new Error('Context handoff checkpoint digest mismatch');
  }
  const source = state.checkpoints.findLast((item) => item.context?.taskId === input.taskId)?.context;
  if (!source) throw new Error('Context handoff requires a source checkpoint');
  const recorded = leaseTimestamp(input.recordedAt, 'context handoff time');
  if (Date.parse(source.expiresAt) <= recorded) throw new Error('Context checkpoint expired');
  if (source.policyVersion !== input.destination.policyVersion) throw new Error('Context checkpoint policy changed');
  const worktree = captureContextWorktree(input.destination.repoId, input.destination.checkout);
  assertContextWorktree({ ...source.worktree, worktreeRoot: worktree.worktreeRoot }, worktree);
  verifyContextEvidence(source, input.destination);
  assertContextWorktree(worktree, captureContextWorktree(input.destination.repoId, input.destination.checkout));
  // Preserve source lineage in the checkpoint chain. Graph generations are local.
  const { graph: _sourceGraph, ...portable } = source;
  return checkpoint(state, 'context-handoff', input.recordedAt, source.evidence.map((item) => item.reference), {
    ...portable,
    worktree,
  });
}

export function recordContextCheckpointAtPath(path: string, input: {
  expectedStateDigest: string;
  context: ContextCheckpoint;
  recordedAt: string;
}): RunState {
  return withRunStateLock(path, (state) => {
    if (state.stateDigest !== input.expectedStateDigest) throw new Error('Context checkpoint state digest mismatch');
    const next = recordContextCheckpoint(state, input.context, input.recordedAt);
    return { state: next, result: next };
  });
}

export function rebindContextCheckpointAtPath(path: string, input: Parameters<typeof rebindContextCheckpoint>[1]): RunState {
  return withRunStateLock(path, (state) => {
    const next = rebindContextCheckpoint(state, input);
    return { state: next, result: next };
  });
}

export function resumeRunFromCheckpointAtPath(path: string, input: Parameters<typeof resumeRunFromCheckpoint>[1]): ExactResumeResult {
  return withRunStateLock(path, (state) => {
    const result = resumeRunFromCheckpoint(state, input);
    return { state: result.state, result };
  });
}

export function resumeRunFromCheckpoint(state: RunState, input: {
  expectedStateDigest: string;
  expectedCheckpointId: string;
  now: string;
  stallAfterMs: number;
  centralOwner: string;
  readyBriefs?: ReadyTaskDispatchInput[];
  reassignmentWorkers?: Record<string, string>;
  blockedExternalEdges?: string[];
  contextScope?: ResumeContextScope;
  contextScopes?: ReadonlyMap<string, ResumeContextScope>;
}): ExactResumeResult {
  verifyRunState(state);
  if (input.expectedStateDigest !== state.stateDigest) throw new Error('resume state digest mismatch');
  const checkpointId = state.checkpoints.at(-1)?.checkpointId;
  if (!checkpointId || checkpointId !== input.expectedCheckpointId) throw new Error('resume checkpoint digest mismatch');
  const nowMs = leaseTimestamp(input.now, 'resume time');
  if (state.integrationWriterLeaseReceipts.some(item => Date.parse(item.recordedAt) > nowMs)) {
    throw new Error('resume predates an integration writer lease event');
  }
  if (state.dispatchExecutions.some(execution => Date.parse(execution.lastHeartbeatAt) > nowMs)) {
    throw new Error('resume predates a dispatch heartbeat or completion');
  }
  const contexts = new Map<string, ContextCheckpoint>();
  for (const item of state.checkpoints) {
    if (item.context) contexts.set(item.context.taskId, item.context);
  }
  for (const [taskId, context] of contexts) {
    const scope = input.contextScopes?.get(taskId) ?? (contexts.size === 1 ? input.contextScope : undefined);
    if (!scope) throw new Error(`Resume requires current context scope for task ${taskId}`);
    if (Date.parse(context.expiresAt) <= nowMs) throw new Error(`Context checkpoint expired for task ${taskId}`);
    if (scope.policyVersion !== context.policyVersion) throw new Error(`Context checkpoint policy changed for task ${taskId}`);
    assertContextWorktree(context.worktree, captureContextWorktree(scope.repoId, scope.checkout));
    verifyContextEvidence(context, scope);
  }
  assertStallThreshold(input.stallAfterMs);
  let next = state;
  const reused: string[] = [];
  const launched: string[] = [];
  const inFlight: string[] = [];
  const preservedBlocked = [
    ...state.externalDeliveryEdges.filter(edge => edge.status === 'blocked').map(edge => edge.edgeId),
    ...(input.blockedExternalEdges ?? []),
  ];
  const restoredLeases = state.integrationWriterLeases.filter((lease) => lease.status === 'active' && Date.parse(lease.expiresAt) > nowMs).map((lease) => lease.leaseId);
  const recoverableLeases = state.integrationWriterLeases.filter((lease) => lease.status === 'active' && Date.parse(lease.expiresAt) <= nowMs).map((lease) => lease.leaseId);
  const briefs = new Map<string, ReadyTaskDispatchInput>();
  for (const brief of input.readyBriefs ?? []) {
    if (briefs.has(brief.taskId)) throw new Error('duplicate ready brief for resume');
    briefs.set(brief.taskId, brief);
  }

  for (const task of state.taskStates) {
    const executions = next.dispatchExecutions.filter((execution) => execution.dispatchId === task.dispatchId);
    const latest = executions.at(-1);
    if (latest?.status === 'completed') {
      reused.push(latest.completedReceiptRef!);
      continue;
    }
    if (latest?.status === 'running') {
      if (nowMs - Date.parse(latest.lastHeartbeatAt) < input.stallAfterMs) {
        inFlight.push(latest.dispatchId);
        continue;
      }
      const newWorkerId = input.reassignmentWorkers?.[latest.dispatchId];
      if (!newWorkerId) {
        preservedBlocked.push(`stalled-without-reassignment:${latest.dispatchId}`);
        continue;
      }
      const reassigned = reassignStalledTaskDispatch(next, { dispatchId: latest.dispatchId, newWorkerId, centralOwner: input.centralOwner, now: input.now, stallAfterMs: input.stallAfterMs });
      next = reassigned.state;
      launched.push(reassigned.execution.dispatchId);
      continue;
    }
    if (task.status !== 'pending' || task.dependencyReadiness !== 'ready') {
      preservedBlocked.push(`not-ready:${task.dispatchId}`);
      continue;
    }
    const brief = briefs.get(task.taskId);
    if (!brief) {
      preservedBlocked.push(`missing-brief:${task.dispatchId}`);
      continue;
    }
    try {
      const dispatched = dispatchReadyTaskInRun(next, { ...brief, centralOwner: input.centralOwner, now: input.now });
      next = dispatched.state;
      if (dispatched.launched) launched.push(dispatched.execution.dispatchId);
    } catch (error) {
      if (!(error instanceof DispatchOwnershipCollision)) throw error;
      preservedBlocked.push(`ownership-collision:${task.dispatchId}`);
    }
  }
  return {
    state: next,
    reused: [...new Set(reused)],
    launched: [...new Set(launched)],
    inFlight: [...new Set(inFlight)],
    preservedBlocked: [...new Set(preservedBlocked)],
    restoredLeases,
    recoverableLeases,
  };
}

export function resumeReadyTasks(input: { completedDispatchIds: string[]; unfinishedReadyDispatchIds: string[]; blockedDispatchIds: string[] }): { reused: string[]; launched: string[]; preservedBlocked: string[] } {
  const seen = new Set<string>();
  for (const partition of [input.completedDispatchIds, input.unfinishedReadyDispatchIds, input.blockedDispatchIds]) {
    if (!Array.isArray(partition)) throw new Error('expected a dispatch list');
    for (const id of partition) {
      if (typeof id !== 'string' || !id || id.trim() !== id || seen.has(id)) {
        throw new Error('invalid or repeated dispatch identity');
      }
      seen.add(id);
    }
  }
  return { reused: [...input.completedDispatchIds], launched: [...input.unfinishedReadyDispatchIds], preservedBlocked: [...input.blockedDispatchIds] };
}

function verifyDurableState(state: RunState): void {
  if (!state.maintenance?.triggerId?.trim() || !state.maintenance.kind || !state.maintenance.evidenceRevision?.trim() || !Number.isInteger(state.maintenance.recursionDepth) || state.maintenance.recursionDepth < 0) throw new Error('invalid maintenance context');
  if (new Set(state.maintenance.coveredTriggerIds).size !== state.maintenance.coveredTriggerIds.length) throw new Error('duplicate covered maintenance trigger');
  const tasksById = dependencyIndex(state.taskStates);
  const evidence = new Set(state.evidenceReferences);
  const dispatchIds = new Set<string>();
  for (const task of state.taskStates) {
    if (!task.taskId.trim() || !task.owner.trim()) throw new Error('invalid durable task identity or ownership');
    requireDigest(task.taskDigest, 'taskDigest');
    if (dispatchIds.has(task.dispatchId)) throw new Error('duplicate dispatch identity');
    dispatchIds.add(task.dispatchId);
    if (task.dispatchId !== stableDispatchId(state.runId, task.taskId, task.taskDigest)) throw new Error('dispatch identity mismatch');
    if (new Set(task.dependsOn).size !== task.dependsOn.length || task.dependsOn.includes(task.taskId)) throw new Error('invalid task dependencies');
    if (task.dependencyReadiness !== readiness(task, tasksById)) throw new Error('dependency readiness mismatch');
    if (task.status === 'running' && task.dependencyReadiness !== 'ready') throw new Error('running task dependencies are not ready');
    if (task.evidenceRefs.some(ref => !evidence.has(ref))) throw new Error('task evidence missing from run');
    if (task.status === 'succeeded' && task.evidenceRefs.length === 0) throw new Error('succeeded task has no evidence reference');
  }
  let priorCheckpointId: string | null = null;
  for (const item of state.checkpoints) {
    const { checkpointId, ...payload } = item;
    if (item.context !== undefined) assertContextCheckpoint(item.context, item.recordedAt);
    if (item.evidenceRefs.some(ref => !ref.trim())) throw new Error('empty evidence reference');
    if (item.priorCheckpointId !== priorCheckpointId || checkpointId !== digest(payload)) throw new Error('invalid checkpoint chain');
    requireDigest(item.taskStateDigest, 'checkpoint taskStateDigest');
    requireDigest(item.maintenanceDigest, 'checkpoint maintenanceDigest');
    if (item.taskStateDigest !== digest(item.taskStates) || item.maintenanceDigest !== digest(item.maintenance)) throw new Error('checkpoint snapshot digest mismatch');
    priorCheckpointId = checkpointId;
  }
  const last = state.checkpoints.at(-1);
  if (last && (last.taskStateDigest !== digest(state.taskStates) || last.maintenanceDigest !== digest(state.maintenance)
    || digest(last.evidenceReferences) !== digest(state.evidenceReferences)
    || digest(last.integrationWriterLeases) !== digest(state.integrationWriterLeases)
    || digest(last.integrationWriterLeaseReceipts) !== digest(state.integrationWriterLeaseReceipts)
    || digest(last.dispatchExecutions) !== digest(state.dispatchExecutions)
    || digest(last.externalDeliveryEdges) !== digest(state.externalDeliveryEdges))) throw new Error('checkpoint does not match current durable state');
  for (const reference of state.evidenceReferences) if (!reference.trim()) throw new Error('empty evidence reference');
  verifyWriterLeases(state);
  verifyDispatchExecutions(state, tasksById);
  const edgeIds = new Set<string>();
  for (const edge of state.externalDeliveryEdges) {
    if (edge.edgeId !== externalDeliveryEdgeId(edge) || edgeIds.has(edge.edgeId) || !/^[a-f0-9]{40}$/.test(edge.sourceCommit) || !edge.package.trim() || !edge.consumer.trim()) throw new Error('invalid external delivery edge');
    const consistent = edge.publishedVersion === null
      ? edge.status === 'blocked' && edge.nextAction === 'observe-published-version'
      : edge.publishedVersion?.trim() && edge.status === 'ready' && edge.nextAction === 'verify-consumer-adoption';
    if (!consistent || edge.resumable !== true) throw new Error('external delivery edge state is inconsistent');
    edgeIds.add(edge.edgeId);
  }
}

function verifyDispatchExecutions(state: RunState, tasks: ReadonlyMap<string, DurableTaskState>): void {
  const active: DispatchExecution[] = [];
  const previous = new Map<string, DispatchExecution>();
  for (const execution of state.dispatchExecutions) {
    const task = tasks.get(execution.taskId);
    if (!task || execution.dispatchId !== task.dispatchId || execution.taskDigest !== task.taskDigest || execution.attempt < 1 || !execution.workerId.trim()) throw new Error('invalid dispatch execution identity');
    const { brief } = execution;
    if (brief.dispatchId !== task.dispatchId || brief.taskId !== task.taskId || brief.taskDigest !== task.taskDigest || brief.owner !== task.owner) {
      throw new Error('worker brief does not match durable task');
    }
    const prior = previous.get(execution.dispatchId);
    if (prior?.status === 'running') throw new Error('duplicate active task dispatch');
    if (prior?.status === 'completed' || execution.attempt !== (prior?.attempt ?? 0) + 1) throw new Error('invalid dispatch attempt order');
    previous.set(execution.dispatchId, execution);
    const assigned = leaseTimestamp(execution.assignedAt, 'dispatch assignedAt');
    const heartbeat = leaseTimestamp(execution.lastHeartbeatAt, 'dispatch lastHeartbeatAt');
    if (heartbeat < assigned || (prior && assigned < Date.parse(prior.lastHeartbeatAt))) throw new Error('invalid dispatch time order');
    if (execution.status === 'running' && task.status !== 'running') throw new Error('active dispatch requires a running task');
    if (execution.status === 'running') {
      assertDispatchOwnership(brief, active);
      active.push(execution);
    }
    if (execution.status === 'completed') {
      if (!execution.completedReceiptRef?.trim()) throw new Error('completed dispatch has no receipt');
      if (task.status !== 'succeeded' || !task.evidenceRefs.includes(execution.completedReceiptRef)) throw new Error('completed dispatch requires matching task evidence');
    }
    if (Buffer.byteLength(JSON.stringify(execution.brief)) > 16_384) throw new Error('persisted worker brief exceeds byte bound');
  }
}

function verifyWriterLeases(state: RunState): void {
  let prior: WriterSnapshot = { integrationWriterLeases: [], integrationWriterLeaseReceipts: [] };
  const matches = (snapshot: WriterSnapshot) =>
    isDeepStrictEqual(snapshot.integrationWriterLeases, prior.integrationWriterLeases)
    && isDeepStrictEqual(snapshot.integrationWriterLeaseReceipts, prior.integrationWriterLeaseReceipts);
  for (const step of state.checkpoints) {
    if (step.action.startsWith('writer-')) {
      const receipt = step.integrationWriterLeaseReceipts.at(-1);
      if (!receipt || step.action !== writerAction(receipt) || receipt.kind === 'recovery' ||
          !['claim', 'collision', 'heartbeat', 'release'].includes(receipt.kind)) {
        throw new Error('invalid integration writer lease receipt action');
      }
      const { repository, claimantRunId: actor } = receipt;
      const now = step.recordedAt;
      // Version one stores the expiry on the checkpoint lease, not in the receipt.
      const expiry = step.integrationWriterLeases.findLast(item => item.repository === repository)?.expiresAt;
      const ttlMs = expiry === undefined ? undefined : leaseTimestamp(expiry, 'lease expiry') - leaseTimestamp(now, 'lease event time');
      const result = writerStep(prior, { repository, actor, now, ttlMs, leaseId: receipt.leaseId,
        kind: receipt.kind === 'collision' ? 'claim' : receipt.kind });
      if (result.snapshot === prior) throw new Error('unexpected duplicate writer lease receipt');
      prior = result.snapshot;
    }
    if (!matches(step)) throw new Error('invalid integration writer lease receipt history');
  }
  if (!matches(state)) throw new Error('integration writer lease history requires checkpoints');
}

export function transitionRun(state: RunState, toPhase: RunPhase, input: unknown, recordedAt = new Date().toISOString(), expectedStateDigest = state.stateDigest): RunState {
  verifyRunState(state);
  if (expectedStateDigest !== state.stateDigest) throw new Error('stale state transition');
  const expected = RUN_PHASES[RUN_PHASES.indexOf(state.phase) + 1];
  if (toPhase !== expected) throw new Error(`expected transition to ${expected ?? 'no later phase'}`);
  const time = leaseTimestamp(recordedAt, 'transition time');
  const checkpoint = state.checkpoints.at(-1);
  const previous = state.receipts.at(-1);
  if ((checkpoint && time < Date.parse(checkpoint.recordedAt)) || (previous && time < Date.parse(previous.recordedAt))) {
    throw new Error('transition predates its checkpoint or prior receipt');
  }
  assertPhaseEvidence(toPhase, input, state);
  const receiptPayload = { runId: state.runId, sequence: state.sequence + 1, fromPhase: state.phase, toPhase, priorStateDigest: state.stateDigest, inputDigest: digest(input), recordedAt };
  const receiptBase = { ...receiptPayload, receiptId: digest(receiptPayload) };
  const nextWithoutDigest = { ...state, phase: toPhase, sequence: state.sequence + 1, phaseEvidence: { ...state.phaseEvidence, [toPhase]: { inputDigest: receiptPayload.inputDigest, recordedAt } }, receipts: [...state.receipts, { ...receiptBase, stateDigest: '' }] };
  const nextDigest = digest(statePayload(nextWithoutDigest));
  const receipt = { ...receiptBase, stateDigest: nextDigest };
  return { ...nextWithoutDigest, receipts: [...state.receipts, receipt], stateDigest: nextDigest };
}

function assertPhaseEvidence(phase: RunPhase, value: unknown, state: RunState): void {
  const record = (item: unknown): Record<string, unknown> =>
    item && typeof item === 'object' && !Array.isArray(item) ? item as Record<string, unknown> : {};
  const input = record(value);
  const text = (item: unknown): item is string => typeof item === 'string' && item.trim().length > 0;
  const nonempty = (items: unknown): items is unknown[] => Array.isArray(items) && items.length > 0
    && Array.from(items).every(item => text(item) || Object.keys(record(item)).length > 0);
  const rows = (items: unknown) => {
    if (items === undefined) return [];
    if (!Array.isArray(items)) throw new Error('phase evidence must be a list');
    return Array.from(items, record);
  };
  if (phase === 'estate-inventory' && !nonempty(record(input.inventory).entries)) throw new Error('estate inventory evidence is required');
  if (phase === 'research' && !nonempty(input.research)) throw new Error('executed research receipts are required');
  if (phase === 'saturation-gate') {
    if (record(input.saturation).ready !== true) throw new Error('saturation gate is not ready');
    if (rows(record(input.saturation).dispositions).some(row => !text(row.status) || row.status === 'missing' || row.status === 'externally-blocked')) throw new Error('blocked saturation cannot advance to conference');
  }
  if (phase === 'independent-briefs') {
    const families = new Set(rows(input.briefs).map(item => item.family).filter(text).map(family => family.trim()));
    if (families.size < 3) {
      const mode = record(input.execution).mode;
      const supportedFallback = text(mode) && ['two-agent', 'combined-role', 'sequential-single-agent'].includes(mode);
      const responsibilities = new Set(rows(record(input.execution).assignments).map(item => item.responsibility));
      const completeResponsibilities = ['lead-resolution', 'product-completeness', 'architecture-verification'].every((responsibility) => responsibilities.has(responsibility));
      const honestProvenance = mode === 'two-agent' ? record(input.execution).independent === true : record(input.execution).independent === false && text(record(input.execution).limitation);
      if (!supportedFallback || !completeResponsibilities || !honestProvenance || !nonempty(input.receipts)) throw new Error('capability-limited briefs require complete responsibilities and honest provenance');
    }
  }
  if (phase === 'heterogeneous-conference') {
    if (!nonempty(record(input.conference).participants)) throw new Error('conference receipt is required');
    if (record(input.conference).highRisk === true && record(input.conference).secondArchitect !== true) throw new Error('high-risk conference requires a second architect');
  }
  if (phase === 'architecture-fixed-point') {
    if (record(input.fixedPoint).converged !== true) throw new Error('architecture fixed point has not converged');
    if (rows(record(input.fixedPoint).dissent).some(item => !text(item.resolutionOwner) || !item.providerReceipt)) throw new Error('material dissent lacks resolution ownership or provider receipt');
  }
  if (phase === 'architect-assignment' && !record(input.assignment).receiptDigest && !record(input.assignment).digest) throw new Error('architect assignment receipt is required');
  if (phase === 'openspec-compilation' && !nonempty(record(input.contract).artifacts)) throw new Error('compiled OpenSpec artifacts are required');
  if (phase === 'contract-freeze' && !record(input.contract).contractDigest) throw new Error('frozen contract receipt is required');
  if (phase === 'swarm-execution' && !nonempty(input.executions)) throw new Error('node execution receipts are required');
  if (phase === 'integration') {
    // The swarm records retries and reuse evidence. Integration must cover exactly its final attempts.
    const swarm = record(input.swarmEvidence ?? input);
    if (digest(swarm) !== state.phaseEvidence['swarm-execution']?.inputDigest) throw new Error('swarm execution evidence mismatch');
    const latest = new Map<string, Record<string, unknown>>();
    for (const execution of rows(swarm.executions)) {
      if (!text(execution.nodeId)) throw new Error('node execution identity required');
      latest.set(execution.nodeId, execution);
    }
    const integrated = rows(input.executions);
    if (!latest.size || integrated.length !== latest.size) throw new Error('missing node executions');
    for (const execution of integrated) {
      const integration = record(execution.integration);
      if (!text(execution.nodeId) || execution.status !== 'integrated' || !isDeepStrictEqual(latest.get(execution.nodeId), execution)
        || !text(execution.sourceDigestAfter) || !text(integration.baseRevision) || integration.sourceDigest !== execution.sourceDigestAfter) {
        throw new Error('all final node executions must be integrated');
      }
      latest.delete(execution.nodeId);
    }
  }
  if (phase === 'adversarial-verification' && (!nonempty(input.reviews) || rows(input.reviews).some(review => review.passed !== true))) {
    throw new Error('passing adversarial review receipts are required');
  }
  if (phase === 'complete') {
    const required = RUN_PHASES.slice(1, -1);
    if (required.some((item) => !state.phaseEvidence[item])) throw new Error('run cannot complete without every phase evidence receipt');
    if (state.blockers.length || input.complete !== true) throw new Error('run cannot complete with blockers or without an explicit completion receipt');
  }
}

let runSchema: Record<string, unknown> | undefined;

function validateSnapshot(value: unknown): asserts value is RunState {
  runSchema ??= JSON.parse(readFileSync(new URL('../schemas/orchestration-run.schema.json', import.meta.url), 'utf8')) as Record<string, unknown>;
  const errors = validateSchemaInstance(runSchema, value);
  if (errors.length) throw new Error(`run schema mismatch: ${errors.slice(0, 4).join(', ')}`);
  verifyRunState(value as RunState);
}

// A file flush covers contents. The rename also changes the parent directory.
function syncRunDirectory(path: string): void {
  if (process.platform === 'win32') return;
  try {
    const directory = openSync(dirname(path), 'r');
    try {
      fsyncSync(directory);
    } finally {
      closeSync(directory);
    }
  } catch (cause) {
    throw new Error('run snapshot visible but durability uncertain: directory sync failed', { cause });
  }
}

function publishRunState(path: string, state: RunState, current?: RunState): void {
  validateSnapshot(state);
  // JSON drops undefined object properties. Validate exactly what recovery
  // will see, including every digest, before replacing the last good file.
  const serialized = `${JSON.stringify(state, null, 2)}\n`;
  const snapshot: unknown = JSON.parse(serialized);
  validateSnapshot(snapshot);
  if (snapshot.stateDigest !== state.stateDigest) throw new Error('snapshot digest changed in serialization');
  if (current) {
    if (current.stateDigest === snapshot.stateDigest) return syncRunDirectory(path);
    if (current.runId !== snapshot.runId || current.changeId !== snapshot.changeId ||
        digest(current.assumptionLedger) !== digest(snapshot.assumptionLedger)) throw new Error('run identity mismatch');
    const advanced = snapshot.receipts.length > current.receipts.length || snapshot.checkpoints.length > current.checkpoints.length;
    if (!advanced || current.receipts.some((receipt, i) => receipt.stateDigest !== snapshot.receipts[i]?.stateDigest) ||
        current.checkpoints.some((checkpoint, i) => checkpoint.checkpointId !== snapshot.checkpoints[i]?.checkpointId)) {
      throw new Error('stale or divergent run history');
    }
  }
  const temporary = `${path}.${randomUUID()}.tmp`;
  const fd = openSync(temporary, 'wx', 0o600);
  try {
    try {
      writeFileSync(fd, serialized, { flush: true });
    } finally {
      closeSync(fd);
    }
    renameSync(temporary, path);
  } catch (error) {
    unlinkSync(temporary);
    throw error;
  }
  // The rename consumed the temporary path. A failed flush must not remove the published file.
  syncRunDirectory(path);
}

export function saveRunState(path: string, state: RunState): void {
  withReservation(path, () => publishRunState(path, state, existsSync(path) ? loadRunState(path) : undefined));
}

export function loadRunState(path: string): RunState {
  const state: unknown = JSON.parse(readFileSync(path, 'utf8'));
  validateSnapshot(state);
  return state;
}

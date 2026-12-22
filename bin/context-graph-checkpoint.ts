import { resolve } from 'node:path';
import { isRecordedInstant } from './validate-schema-instance.ts';
import { assertContextCheckpointMetadata, type ContextCheckpoint } from './context-checkpoint.ts';
import { observeContextGraph, refreshContextGraph } from './context-graph.ts';
import { loadRunState, recordContextCheckpointAtPath } from './orchestration-run-state.ts';

export async function prepareGraphCheckpoint(input: Parameters<typeof observeContextGraph>[0] & {
  statePath: string;
  durableRunId: string;
  dispatchId: string;
  attempt: number;
  leaseId: string;
  previousGeneration?: string;
  context: Omit<ContextCheckpoint, 'worktree' | 'graph'>;
}) {
  const { call, previousGeneration } = input;
  if (!input.checkout.trim() || !input.statePath.trim()) throw new Error('Graph checkpoint requires checkout and state paths');
  const statePath = resolve(input.statePath);
  const context = structuredClone(input.context);
  const state = loadRunState(statePath);
  const dispatch = state.dispatchExecutions.findLast((item) => item.dispatchId === input.dispatchId);
  const lease = state.integrationWriterLeases.find((item) => item.leaseId === input.leaseId);
  if (state.runId !== input.durableRunId || dispatch?.status !== 'running'
    || dispatch.taskId !== context.taskId || dispatch.attempt !== input.attempt
    || lease?.status !== 'active' || lease.holderRunId !== state.runId || lease.repository !== input.repoId
    || !(Date.parse(lease.expiresAt) > Date.now())) {
    throw new Error('Graph checkpoint requires a running dispatch and current repository lease');
  }
  if (typeof context.expiresAt !== 'string' || !isRecordedInstant(context.expiresAt)) {
    throw new Error('Invalid graph checkpoint expiry');
  }
  const expiry = Math.min(Date.parse(lease.expiresAt), Date.parse(context.expiresAt));
  const requireCurrent = () => {
    if (loadRunState(statePath).stateDigest !== state.stateDigest) throw new Error('Graph checkpoint state digest mismatch');
    const now = Date.now();
    if (now >= expiry) throw new Error('Graph checkpoint expired during preparation');
    if (now < Date.parse(lease.acquiredAt) || now < Date.parse(dispatch.assignedAt)) {
      throw new Error('Graph checkpoint lease or dispatch has not started');
    }
    return new Date(now).toISOString();
  };
  assertContextCheckpointMetadata(context, requireCurrent());
  const request: Parameters<typeof observeContextGraph>[0] = {
    checkout: resolve(input.checkout), repoId: input.repoId, project: input.project, paths: structuredClone(input.paths),
    call(tool, args) {
      // A coverage lookup can outlive the lease that authorized the refresh.
      requireCurrent();
      return call(tool, args);
    },
  };
  const observed = previousGeneration === undefined
    ? await observeContextGraph(request)
    : await refreshContextGraph({ ...request, previousGeneration });
  const recordedAt = requireCurrent();
  const updated = recordContextCheckpointAtPath(statePath, {
    expectedStateDigest: state.stateDigest, recordedAt,
    context: { ...context, ...observed, expiresAt: new Date(expiry).toISOString() },
  });
  return {
    checkout: observed.worktree.worktreeRoot,
    checkpointId: updated.checkpoints.at(-1)!.checkpointId,
    expiresAt: new Date(expiry).toISOString(),
  };
}

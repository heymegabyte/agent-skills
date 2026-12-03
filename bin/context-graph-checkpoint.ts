import type { ContextCheckpoint } from './context-checkpoint.ts';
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
  const state = loadRunState(input.statePath);
  const dispatch = state.dispatchExecutions.findLast((item) => item.dispatchId === input.dispatchId);
  const lease = state.integrationWriterLeases.find((item) => item.leaseId === input.leaseId);
  if (state.runId !== input.durableRunId || dispatch?.status !== 'running'
    || dispatch.taskId !== input.context.taskId || dispatch.attempt !== input.attempt
    || lease?.status !== 'active' || lease.holderRunId !== state.runId || lease.repository !== input.repoId
    || !(Date.parse(lease.expiresAt) > Date.now())) {
    throw new Error('Graph checkpoint requires a running dispatch and current repository lease');
  }
  const observed = input.previousGeneration === undefined
    ? await observeContextGraph(input)
    : await refreshContextGraph({ ...input, previousGeneration: input.previousGeneration });
  const recordedAt = new Date().toISOString();
  const expiry = Math.min(Date.parse(lease.expiresAt), Date.parse(input.context.expiresAt));
  if (!(expiry > Date.parse(recordedAt))) throw new Error('Graph checkpoint expired during preparation');
  const updated = recordContextCheckpointAtPath(input.statePath, {
    expectedStateDigest: state.stateDigest, recordedAt,
    context: { ...input.context, ...observed, expiresAt: new Date(expiry).toISOString() },
  });
  return {
    checkout: observed.worktree.worktreeRoot,
    checkpointId: updated.checkpoints.at(-1)!.checkpointId,
    expiresAt: new Date(expiry).toISOString(),
  };
}

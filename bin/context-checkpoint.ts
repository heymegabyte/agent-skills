import type { ContextWorktree } from './context-worktree.ts';

export interface ContextCheckpoint {
  worktree: ContextWorktree;
  taskId: string;
  policyVersion: string;
  toolVersions: Record<string, string>;
  graph?: { project: string; generation: string; scope: string };
  evidence: { reference: string; sha256: string; complete: boolean }[];
  decisions: string[];
  failedAttempts: string[];
  uncertainties: string[];
  tests: string[];
  nextAction: string;
  expiresAt: string;
}

const nonempty = (item: unknown): item is string => typeof item === 'string' && item.trim().length > 0;
const object = (item: unknown): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item);
const sha256 = (item: unknown) => nonempty(item) && /^[a-f0-9]{64}$/.test(item);

export function assertContextCheckpointMetadata(value: unknown, recordedAt: string): asserts value is Record<string, unknown> {
  if (!object(value) || Buffer.byteLength(JSON.stringify(value)) > 32_768) throw new Error('Invalid or oversized context checkpoint');
  const { taskId, policyVersion, toolVersions, evidence, nextAction, expiresAt } = value;
  if (!nonempty(taskId) || !nonempty(policyVersion) || !nonempty(nextAction)
    || !object(toolVersions) || !Object.keys(toolVersions).length || !Object.values(toolVersions).every(nonempty)) {
    throw new Error('Invalid context checkpoint metadata');
  }
  if (!Array.isArray(evidence) || !evidence.every((item) => object(item)
    && nonempty(item.reference) && sha256(item.sha256) && typeof item.complete === 'boolean')) {
    throw new Error('Invalid context checkpoint evidence references');
  }
  const references = new Set<string>();
  for (const { reference } of evidence) {
    if (references.has(reference) || (reference.startsWith('rtk:') && !/^rtk:[a-f0-9]{32}$/.test(reference))) {
      throw new Error('Duplicate or malformed context evidence reference');
    }
    references.add(reference);
  }
  for (const key of ['decisions', 'failedAttempts', 'uncertainties', 'tests']) {
    const entries = value[key];
    if (!Array.isArray(entries) || !entries.every(nonempty)) throw new Error(`Invalid context checkpoint ${key}`);
  }
  if (!nonempty(expiresAt) || !Number.isFinite(Date.parse(expiresAt)) || !(Date.parse(expiresAt) > Date.parse(recordedAt))) {
    throw new Error('Invalid context checkpoint expiry');
  }
}

export function assertContextCheckpoint(value: unknown, recordedAt: string): asserts value is ContextCheckpoint {
  assertContextCheckpointMetadata(value, recordedAt);
  const { worktree, graph } = value;
  if (!object(worktree) || !nonempty(worktree.repoId) || !nonempty(worktree.worktreeRoot)
    || !nonempty(worktree.commit) || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(worktree.commit)
    || !sha256(worktree.dirtyFingerprint)) throw new Error('Invalid context checkpoint worktree');
  if (graph !== undefined && (!object(graph) || ![graph.project, graph.generation, graph.scope].every(nonempty))) {
    throw new Error('Invalid context checkpoint graph metadata');
  }
}

import { execFile } from 'node:child_process';
import { isAbsolute, win32 } from 'node:path';
import { promisify } from 'node:util';
import { realpathSync } from 'node:fs';
import { assertContextWorktree, captureContextWorktree, contextGitEnvironment, type ContextWorktree } from './context-worktree.ts';

type GraphTool = 'search_graph' | 'trace_path' | 'get_architecture';
interface GraphReply {
  isError?: boolean;
  structuredContent?: unknown;
}
type CallGraph = (tool: GraphTool | 'index_status' | 'check_index_coverage' | 'index_repository', args: Record<string, unknown>) => Promise<GraphReply>;

const execute = promisify(execFile);

export class GraphIndexUnavailableError extends Error {}

export const graphIndexFallbackReasons = {
  missing: 'Codebase Memory index is missing for the active project',
  corrupt: 'Codebase Memory index is corrupt for the active project',
};

function graphIndexError(reply: GraphReply) {
  const data = reply.structuredContent as { error?: unknown } | undefined;
  if (reply.isError === true && data?.error === 'project not found or not indexed') {
    throw new GraphIndexUnavailableError(graphIndexFallbackReasons.missing);
  }
  if (reply.isError === true && data?.error === 'project store is corrupt (left untouched); run index_repository to rebuild it') {
    throw new GraphIndexUnavailableError(graphIndexFallbackReasons.corrupt);
  }
}

export function bindCodebaseMemoryCli(binary: string, checkout: string, env = process.env): CallGraph {
  if (!isAbsolute(binary)) throw new Error('Codebase Memory requires an absolute executable path');
  if (!checkout.trim()) throw new Error('Codebase Memory requires a checkout');
  return async (tool, args) => {
    const { stdout } = await execute(binary, ['cli', '--quiet', '--json', tool, JSON.stringify(args)], {
      cwd: checkout,
      env: contextGitEnvironment(env),
      timeout: tool === 'index_repository' ? 90_000 : 15_000,
      maxBuffer: 1024 * 1024,
    }).catch((error: unknown) => {
      const failed = error as { code?: unknown; stdout?: unknown };
      if (tool === 'index_status' && failed.code === 1 && typeof failed.stdout === 'string') {
        let reply: GraphReply | undefined;
        try { reply = JSON.parse(failed.stdout); } catch { /* Preserve the process failure. */ }
        if (reply) graphIndexError(reply);
      }
      throw error;
    });
    const reply = record(JSON.parse(stdout));
    if (typeof reply.isError !== 'boolean') throw new Error('Unexpected Codebase Memory result envelope');
    return { ...reply, isError: reply.isError, structuredContent: reply.structuredContent };
  };
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Unexpected Codebase Memory reply');
  return value as Record<string, unknown>;
}

async function assertProjectRoot(call: CallGraph, project: string, root: string) {
  const result = await call('index_status', { project, format: 'json' });
  if (result.isError) throw new Error('Codebase Memory failed: index_status');
  const status = record(result.structuredContent);
  if (status.project !== project || status.status !== 'ready' || typeof status.root_path !== 'string'
    || realpathSync(status.root_path) !== root) throw new Error('Codebase Memory project root mismatch');
}

async function assertPathCoverage(call: CallGraph, project: string, paths: string[], generation?: string) {
  const result = await call('check_index_coverage', { project, format: 'json', paths, path_limit: paths.length });
  if (result.isError) throw new Error('Codebase Memory failed: check_index_coverage');
  const coverage = record(result.structuredContent);
  const metadata = record(coverage.metadata);
  if (coverage.project !== project || typeof metadata.generation !== 'string' || !metadata.generation.trim()
    || (generation !== undefined && metadata.generation !== generation)
    || metadata.generation_matches !== true || metadata.hash_records_complete !== true
    || coverage.path_has_more !== false || !Array.isArray(coverage.paths)
    || coverage.paths.length !== paths.length) throw new Error('Codebase Memory coverage is incomplete or stale');
  const rows = coverage.paths.map(record);
  if (!paths.every((path) => rows.some((row) => row.requested_path === path
    && row.freshness === 'metadata_match' && row.status === 'no_recorded_issue'))) {
    throw new Error('Codebase Memory path coverage is incomplete or stale');
  }
  return metadata.generation;
}

function observationPaths(input: { project: string; paths: readonly string[] }) {
  const paths = Array.isArray(input.paths) ? [...new Set<string>(input.paths)] : [];
  if (!input.project.trim() || paths.length < 1 || paths.length > 128
    || paths.some((path) => typeof path !== 'string' || !path || path.includes('\0')
      || /^[A-Za-z]:/.test(path) || win32.isAbsolute(path) || path.split(/[\\/]/).includes('..'))) {
    throw new Error('Codebase Memory requires an explicit project and bounded relative path coverage');
  }
  return paths;
}

export async function observeContextGraph(input: {
  checkout: string; repoId: string; project: string; paths: readonly string[]; call: CallGraph;
}) {
  const paths = observationPaths(input);
  const worktree = captureContextWorktree(input.repoId, input.checkout);
  await assertProjectRoot(input.call, input.project, worktree.worktreeRoot);
  const generation = await assertPathCoverage(input.call, input.project, paths);
  assertContextWorktree(worktree, captureContextWorktree(input.repoId, input.checkout));
  return { worktree, graph: { project: input.project, generation, scope: 'worktree' } };
}

export async function refreshContextGraph(input: Parameters<typeof observeContextGraph>[0] & {
  previousGeneration: string;
}) {
  const paths = observationPaths(input);
  if (!input.previousGeneration.trim()) throw new Error('Codebase Memory refresh requires a baseline generation');
  const worktree = captureContextWorktree(input.repoId, input.checkout);
  await assertProjectRoot(input.call, input.project, worktree.worktreeRoot);
  const coverage = await input.call('check_index_coverage', {
    project: input.project, format: 'json', paths, path_limit: paths.length,
  });
  if (coverage.isError) throw new Error('Codebase Memory failed: check_index_coverage');
  const baseline = record(coverage.structuredContent);
  const metadata = record(baseline.metadata);
  const mode = metadata.index_mode;
  if (baseline.project !== input.project || metadata.generation !== input.previousGeneration
    || metadata.generation_matches !== true
    || (mode !== 'fast' && mode !== 'moderate' && mode !== 'full')) {
    throw new Error('Codebase Memory refresh requires a verified baseline generation and index mode');
  }
  assertContextWorktree(worktree, captureContextWorktree(input.repoId, input.checkout));
  const refreshed = await input.call('index_repository', {
    name: input.project, repo_path: worktree.worktreeRoot, mode,
  });
  if (refreshed.isError || record(refreshed.structuredContent).status !== 'indexed') {
    throw new Error('Codebase Memory refresh did not finish indexing');
  }
  const observed = await observeContextGraph(input);
  assertContextWorktree(worktree, observed.worktree);
  if (observed.graph.generation === input.previousGeneration) {
    throw new Error('Codebase Memory refresh did not advance the graph generation');
  }
  return observed;
}

export async function queryContextGraph(input: {
  indexedWorktree: ContextWorktree;
  checkout: string;
  repoId: string;
  project: string;
  generation: string;
  paths: readonly string[];
  tool: GraphTool;
  args: Record<string, unknown>;
  call: CallGraph;
}): Promise<GraphReply> {
  if (!['search_graph', 'trace_path', 'get_architecture'].includes(input.tool)) throw new Error('Unsupported context graph tool');
  const paths = observationPaths(input);
  if (!input.generation.trim()) {
    throw new Error('Codebase Memory requires an explicit project, generation and bounded path coverage');
  }
  let args = input.args;
  if (input.tool === 'trace_path') {
    const { depth = 2, limit = 30, max_output_tokens = 1536 } = args;
    for (const [key, value, ceiling] of [
      ['depth', depth, 4], ['limit', limit, 30], ['max_output_tokens', max_output_tokens, 1536],
    ] as const) {
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > ceiling) {
        throw new Error(`Codebase Memory trace ${key} must be an integer from 1 to ${ceiling}`);
      }
    }
    args = { ...args, depth, limit, max_output_tokens };
  }
  const assertWorktree = () => assertContextWorktree(input.indexedWorktree, captureContextWorktree(input.repoId, input.checkout));
  const checked = async (tool: Parameters<CallGraph>[0], args: Record<string, unknown>) => {
    const reply = await input.call(tool, { ...args, project: input.project, format: 'json' });
    if (reply.isError) throw new Error(`Codebase Memory failed: ${tool}`);
    return reply;
  };
  assertWorktree();
  await assertProjectRoot(checked, input.project, input.indexedWorktree.worktreeRoot);
  await assertPathCoverage(checked, input.project, paths, input.generation);
  const reply = await checked(input.tool, args);
  await assertPathCoverage(checked, input.project, paths, input.generation);
  assertWorktree();
  return reply;
}

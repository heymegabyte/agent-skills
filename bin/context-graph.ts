import { execFile } from 'node:child_process';
import { isAbsolute } from 'node:path';
import { promisify } from 'node:util';
import { realpathSync } from 'node:fs';
import { assertContextWorktree, captureContextWorktree, type ContextWorktree } from './context-worktree.ts';

type GraphTool = 'search_graph' | 'trace_path' | 'get_architecture';
interface GraphReply {
  isError?: boolean;
  structuredContent?: unknown;
}
type CallGraph = (tool: GraphTool | 'index_status' | 'check_index_coverage', args: Record<string, unknown>) => Promise<GraphReply>;

const execute = promisify(execFile);

export function bindCodebaseMemoryCli(binary: string, checkout: string, env = process.env): CallGraph {
  if (!isAbsolute(binary)) throw new Error('Codebase Memory requires an absolute executable path');
  return async (tool, args) => {
    const { stdout } = await execute(binary, ['cli', '--quiet', '--json', tool, JSON.stringify(args)], {
      cwd: checkout,
      env,
      timeout: 15_000,
      maxBuffer: 1024 * 1024,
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
  const paths = [...new Set(input.paths)];
  if (!input.project.trim() || !input.generation.trim() || paths.length < 1 || paths.length > 128) {
    throw new Error('Codebase Memory requires an explicit project, generation and bounded path coverage');
  }
  const assertWorktree = () => assertContextWorktree(input.indexedWorktree, captureContextWorktree(input.repoId, input.checkout));
  const checked = async (tool: Parameters<CallGraph>[0], args: Record<string, unknown>) => {
    const reply = await input.call(tool, { ...args, project: input.project, format: 'json' });
    if (reply.isError) throw new Error(`Codebase Memory failed: ${tool}`);
    return reply;
  };
  const assertCoverage = async () => {
    const reply = await checked('check_index_coverage', { paths, path_limit: paths.length });
    const coverage = record(reply.structuredContent);
    const metadata = record(coverage.metadata);
    if (coverage.project !== input.project || metadata.generation !== input.generation
      || metadata.generation_matches !== true || metadata.hash_records_complete !== true
      || coverage.path_has_more !== false || !Array.isArray(coverage.paths)
      || coverage.paths.length !== paths.length) throw new Error('Codebase Memory coverage is incomplete or stale');
    const rows = coverage.paths.map(record);
    if (!paths.every((path) => rows.some((row) => row.requested_path === path
      && row.freshness === 'metadata_match' && row.status === 'no_recorded_issue'))) {
      throw new Error('Codebase Memory path coverage is incomplete or stale');
    }
  };
  assertWorktree();
  const status = record((await checked('index_status', {})).structuredContent);
  if (status.project !== input.project || status.status !== 'ready' || typeof status.root_path !== 'string'
    || realpathSync(status.root_path) !== input.indexedWorktree.worktreeRoot) throw new Error('Codebase Memory project root mismatch');
  await assertCoverage();
  const reply = await checked(input.tool, input.args);
  await assertCoverage();
  assertWorktree();
  return reply;
}

import { readFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { bindCodebaseMemoryCli, queryContextGraph } from './context-graph.ts';
import { loadRunState } from './orchestration-run-state.ts';

async function main() {
  const [binary, statePath, taskId, checkpointId, repoId, checkout, tool, request] = process.argv.slice(2);
  if (!binary || !statePath || !taskId || !checkpointId || !repoId || !checkout || !request
    || (tool !== 'search_graph' && tool !== 'trace_path' && tool !== 'get_architecture')) {
    throw new Error('Usage: context-graph-query BINARY STATE TASK CHECKPOINT REPO CHECKOUT TOOL REQUEST_JSON');
  }
  const { paths, args } = JSON.parse(request);
  if (!Array.isArray(paths) || paths.length === 0 || paths.length > 128
    || !paths.every((path) => typeof path === 'string' && path.length > 0 && !isAbsolute(path) && !path.split(/[\\/]/).includes('..'))
    || !args || typeof args !== 'object' || Array.isArray(args)) {
    throw new Error('Graph query requires relative coverage paths and a tool argument object');
  }

  const state = loadRunState(statePath);
  if (state.checkpoints.at(-1)?.checkpointId !== checkpointId) throw new Error('Graph query checkpoint digest mismatch');
  const context = state.checkpoints.findLast((item) => item.context?.taskId === taskId)?.context;
  if (!context?.graph) throw new Error('Graph query requires a current indexed context checkpoint');
  if (Date.parse(context.expiresAt) <= Date.now()) throw new Error('Graph query checkpoint expired');
  const policy = JSON.parse(readFileSync(new URL('../config/instruction-targets.json', import.meta.url), 'utf8'));
  if (context.policyVersion !== policy.canonicalPolicy.policyVersion) throw new Error('Graph query checkpoint policy changed');

  const reply = await queryContextGraph({
    indexedWorktree: context.worktree, repoId, checkout,
    project: context.graph.project, generation: context.graph.generation,
    tool, paths, args, call: bindCodebaseMemoryCli(binary, checkout),
  });
  if (Date.parse(context.expiresAt) <= Date.now()) throw new Error('Graph query checkpoint expired during query');
  if (loadRunState(statePath).stateDigest !== state.stateDigest) throw new Error('Graph query state changed during query');
  process.stdout.write(JSON.stringify(reply) + '\n');
}

main().catch((error: unknown) => {
  process.stderr.write(`context-graph-query: ${error instanceof Error ? error.message : 'query failed'}\n`);
  process.exitCode = 1;
});

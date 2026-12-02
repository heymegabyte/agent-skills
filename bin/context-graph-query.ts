import { readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { bindCodebaseMemoryCli, queryContextGraph } from './context-graph.ts';
import { loadRunState } from './orchestration-run-state.ts';
import { assertContextWorktree, captureContextWorktree } from './context-worktree.ts';

function loadGraphContext(statePath: string, taskId: string) {
  const state = loadRunState(statePath);
  const context = state.checkpoints.findLast((item) => item.context?.taskId === taskId)?.context;
  if (!context?.graph) throw new Error('Graph query requires a current indexed context checkpoint');
  if (Date.parse(context.expiresAt) <= Date.now()) throw new Error('Graph query checkpoint expired');
  const policy = JSON.parse(readFileSync(new URL('../config/instruction-targets.json', import.meta.url), 'utf8'));
  if (context.policyVersion !== policy.canonicalPolicy.policyVersion) throw new Error('Graph query checkpoint policy changed');
  return { state, context, graph: context.graph };
}

function writeBinding(argv: string[], requireDispatch = false) {
  const [binary, statePath, taskId, repoId, checkout, runId, dispatchId, attempt, leaseId, checkpointId] = argv;
  if (argv.length !== (requireDispatch ? 10 : 5) || !isAbsolute(binary) || !statePath || !taskId || !repoId || !checkout) {
    throw new Error('Usage: context-graph-query --binding BINARY STATE TASK REPO CHECKOUT, or --dispatch-binding with RUN DISPATCH ATTEMPT LEASE CHECKPOINT appended');
  }
  const { state, context } = loadGraphContext(statePath, taskId);
  const head = state.checkpoints.at(-1)!;
  let deadline = Date.parse(context.expiresAt);
  if (requireDispatch) {
    const dispatch = state.dispatchExecutions.findLast((item) => item.dispatchId === dispatchId);
    const lease = state.integrationWriterLeases.find((item) => item.leaseId === leaseId);
    if (state.runId !== runId || head.checkpointId !== checkpointId
      || dispatch?.status !== 'running' || dispatch.taskId !== taskId || String(dispatch.attempt) !== attempt
      || lease?.status !== 'active' || lease.holderRunId !== runId || lease.repository !== repoId
      || !(Date.parse(lease.expiresAt) > Date.now())) {
      throw new Error('Graph binding requires the current dispatch, repository lease and checkpoint');
    }
    deadline = Math.min(deadline, Date.parse(lease.expiresAt));
  }
  const observed = captureContextWorktree(repoId, checkout);
  assertContextWorktree(context.worktree, observed);
  if (requireDispatch && (loadRunState(statePath).stateDigest !== state.stateDigest || Date.now() >= deadline)) {
    throw new Error('Graph binding state changed or expired during verification');
  }
  const binding = {
    node: process.execPath, binary, statePath: resolve(statePath), taskId,
    checkpointId: head.checkpointId, repoId, checkout: observed.worktreeRoot,
  };
  process.stdout.write(JSON.stringify(binding) + '\n');
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === '--binding' || argv[0] === '--dispatch-binding') {
    return writeBinding(argv.slice(1), argv[0] === '--dispatch-binding');
  }
  const [binary, statePath, taskId, checkpointId, repoId, checkout, tool, request] = argv;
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

  const { state, context, graph } = loadGraphContext(statePath, taskId);
  if (state.checkpoints.at(-1)?.checkpointId !== checkpointId) throw new Error('Graph query checkpoint digest mismatch');
  const reply = await queryContextGraph({
    indexedWorktree: context.worktree, repoId, checkout,
    project: graph.project, generation: graph.generation,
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

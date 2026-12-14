import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bindCodebaseMemoryCli, GraphIndexUnavailableError, queryContextGraph } from './context-graph.ts';
import { directTestCallers, testFilesFromGraph } from './context-graph-test-candidates.ts';
import { qualifiedGraphDefinition, contractReferences, literalReferences, readScopedGraphSource, relativeGraphPath } from './context-graph-references.ts';
import { moduleHotspots, sourceDecisionCount } from './context-graph-hotspots.ts';
import { orderedGraphSlices, type ChangeSlice } from './context-graph-plan.ts';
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
  if (loadRunState(statePath).stateDigest !== state.stateDigest || Date.now() >= deadline) {
    throw new Error('Graph binding state changed or expired during verification');
  }
  const binding = {
    node: process.execPath, binary, statePath: resolve(statePath), taskId,
    checkpointId: head.checkpointId, repoId, checkout: observed.worktreeRoot,
  };
  process.stdout.write(JSON.stringify(binding) + '\n');
}

const escapePattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function validPath(path: unknown): path is string {
  return relativeGraphPath(path) && !/^[A-Za-z]:/.test(path) && !path.includes('\0');
}

function parseRequest(request: string) {
  let value;
  try {
    value = JSON.parse(request);
  } catch {
    throw new Error('Graph request must be valid JSON');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.keys(value).some((key) => key !== 'paths' && key !== 'args')) {
    throw new Error('Graph request requires a paths and args object');
  }
  return value;
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === '--binding' || argv[0] === '--dispatch-binding') {
    return writeBinding(argv.slice(1), argv[0] === '--dispatch-binding');
  }
  const [binary, statePath, taskId, checkpointId, repoId, checkout, tool, request] = argv;
  if (argv.length !== 8 || !binary || !isAbsolute(binary) || !statePath || !taskId || !checkpointId || !repoId || !checkout || !request
    || !['search_graph', 'trace_path', 'get_architecture', 'impact', 'hotspots', 'change_plan'].includes(tool)) {
    throw new Error('Usage: context-graph-query BINARY STATE TASK CHECKPOINT REPO CHECKOUT TOOL REQUEST_JSON');
  }
  const { paths, args } = parseRequest(request);
  if (!Array.isArray(paths) || paths.length === 0 || paths.length > 128
    || !paths.every(validPath)
    || !args || typeof args !== 'object' || Array.isArray(args)) {
    throw new Error('Graph query requires relative coverage paths and a tool argument object');
  }

  const { min_incoming: minIncoming = 3, min_decisions: minDecisions = 3, typescript_module: compiler } = args;
  const slices: ChangeSlice[] = args.slices;
  if (tool === 'change_plan' && (
    !Array.isArray(slices) || slices.length < 2 || slices.length > 4
    || !slices.every((slice) => slice && typeof slice.symbol === 'string'
      && slice.symbol.length <= 200 && slice.symbol.includes('.')
      && slice.symbol.split('.').every((part: string) => part.trim().length > 0)
      && validPath(slice.path) && paths.includes(slice.path))
    || new Set(slices.map(({ symbol }) => symbol)).size !== slices.length
  )) throw new Error('Graph change plan requires two to four unique qualified symbols and covered source paths');
  if (tool === 'hotspots' && (
    paths.length > 4
    || (compiler !== undefined && (typeof compiler !== 'string' || !isAbsolute(compiler)))
    || ![minIncoming, minDecisions].every((threshold) => Number.isInteger(threshold) && threshold >= 1 && threshold <= 100)
  )) throw new Error('Hotspot review requires up to four relative module paths and bounded positive thresholds');

  const impactModes = ['calls', 'data_flow', 'cross_service', 'topology', 'deploy', 'run'];
  const { function_name: target, mode = 'calls', code_path: codePath, references, rename_check: renameCheck } = args;
  if (tool === 'impact' && (
    typeof target !== 'string' || !target.trim() || target.length > 200 || !impactModes.includes(mode)
  )) throw new Error('Impact query requires one exact function or resource name and a supported mode');
  if (tool === 'impact' && args.include_tests !== undefined && typeof args.include_tests !== 'boolean') {
    throw new Error('Impact include_tests must be a boolean');
  }
  if (tool === 'impact' && (codePath !== undefined || references !== undefined || renameCheck !== undefined) && (
    !validPath(codePath) || !paths.includes(codePath)
    || (references !== undefined && (
      !Array.isArray(references) || references.length < 1 || references.length > 12 || !references.every(validPath)
    ))
  )) throw new Error('Impact references require a covered code path and up to 12 explicit source paths');
  if (tool === 'impact' && renameCheck !== undefined && (
    !renameCheck || !Array.isArray(renameCheck.literals) || renameCheck.literals.length < 1 || renameCheck.literals.length > 4
    || !renameCheck.literals.every((literal: unknown) => typeof literal === 'string' && literal.length <= 160
      && /^(?:\/[A-Za-z0-9_./%:-]*|[A-Z_][A-Z0-9_]*)$/.test(literal))
    || ![renameCheck.contract_paths, renameCheck.infrastructure_paths].every((files) =>
      Array.isArray(files) && files.length >= 1 && files.length <= 6 && files.every(validPath))
  )) throw new Error('Rename cross-check requires endpoint or environment literals and explicit contract and infrastructure paths');


  try {
    const { state, context, graph } = loadGraphContext(statePath, taskId);
    if (state.checkpoints.at(-1)?.checkpointId !== checkpointId) throw new Error('Graph query checkpoint digest mismatch');
    const common = {
      indexedWorktree: context.worktree, repoId, checkout,
      project: graph.project, generation: graph.generation,
      paths, call: bindCodebaseMemoryCli(binary, checkout),
    };
    let reply: unknown;
    if (tool === 'impact') {
      const dependencies = await queryContextGraph({
        ...common, tool: 'search_graph',
        args: {
          name_pattern: `^${escapePattern(target)}$`,
          include_connected: true, limit: 12, max_output_tokens: 1024,
        },
      });
      const qualified = codePath ? qualifiedGraphDefinition(dependencies.structuredContent, codePath, target) : undefined;
      if (codePath && !qualified) {
        throw new Error('Codebase Memory did not confirm the requested code definition');
      }
      const callPathsAndImpact = await queryContextGraph({
        ...common, tool: 'trace_path', args: {
          function_name: qualified ?? target, direction: 'both', depth: 2, mode, limit: 30, max_output_tokens: 1536,
          ...(args.include_tests === true ? { include_tests: true } : {}),
        },
      });
      const graphDiagnostics = {
        source: 'codebase_memory', mode, depth: 2, resultLimit: 30,
        scope: (mode === 'calls' || mode === 'data_flow')
          ? 'Indexed relationships within the trace bounds.'
          : 'Indexed relationships within the trace bounds. Verify service boundaries against source and deployment configuration.',
      };
      let directTests: string[] | undefined;
      if (args.include_tests === true) {
        const callers = directTestCallers(callPathsAndImpact.structuredContent);
        directTests = [];
        if (callers.length) {
          const found = await queryContextGraph({
            ...common, tool: 'search_graph',
            args: { qn_pattern: `^(${callers.map(escapePattern).join('|')})$`, limit: 24, max_output_tokens: 1536 },
          });
          directTests = testFilesFromGraph(found.structuredContent, callers);
        }
      }
      let sourceReferences;
      let renameEvidence;
      if (codePath && (references || renameCheck)) {
        const root = context.worktree.worktreeRoot;
        if (references) sourceReferences = literalReferences(root, codePath, target, references);
        if (renameCheck) renameEvidence = {
          source: contractReferences(root, renameCheck.literals, [codePath]),
          contracts: contractReferences(root, renameCheck.literals, renameCheck.contract_paths),
          infrastructure: contractReferences(root, renameCheck.literals, renameCheck.infrastructure_paths),
          scope: 'Literal matches in the selected files. Dynamic references require separate verification.',
        };
        assertContextWorktree(context.worktree, captureContextWorktree(repoId, checkout));
      }
      reply = {
        dependencies, callPathsAndImpact, graphDiagnostics,
        ...(codePath ? { graphDefinition: { path: codePath, symbol: target } } : {}),
        ...(sourceReferences ? { sourceReferences } : {}),
        ...(renameEvidence ? { renameEvidence } : {}),
        ...(directTests ? { testPlan: { worktree: context.worktree, directTests } } : {}),
      };
    } else if (tool === 'change_plan') {
      const definitions = await queryContextGraph({
        ...common, tool: 'search_graph', args: {
          qn_pattern: `^(${slices.map(({ symbol }) => escapePattern(symbol)).join('|')})$`, limit: 12,
        },
      });
      const traces = await Promise.all(slices.map(async ({ symbol }) => (await queryContextGraph({
        ...common, tool: 'trace_path', args: { function_name: symbol, direction: 'outbound', mode: 'calls', depth: 1 },
      })).structuredContent));
      reply = orderedGraphSlices(slices, definitions.structuredContent, traces);
    } else if (tool === 'hotspots') {
      const modules = [];
      for (const path of new Set<string>(paths)) {
        const match = await queryContextGraph({
          ...common, tool: 'search_graph', paths: [path],
          args: { file_pattern: path, limit: 80, max_output_tokens: 2048 },
        });
        const source = readScopedGraphSource(context.worktree.worktreeRoot, path);
        const complexity = source === undefined ? null
          : sourceDecisionCount(context.worktree.worktreeRoot, path, source, compiler);
        modules.push(moduleHotspots(match.structuredContent, path, minIncoming, complexity, minDecisions));
      }
      assertContextWorktree(context.worktree, captureContextWorktree(repoId, checkout));
      reply = { modules, thresholds: { minIncoming, minDecisions } };
    } else if (tool === 'search_graph' || tool === 'trace_path' || tool === 'get_architecture') {
      reply = await queryContextGraph({ ...common, tool, args });
    }
    if (Date.parse(context.expiresAt) <= Date.now()) throw new Error('Graph query checkpoint expired during query');
    if (loadRunState(statePath).stateDigest !== state.stateDigest) throw new Error('Graph query state changed during query');
    process.stdout.write(JSON.stringify(reply) + '\n');
  } catch (error) {
    const indexUnavailable = error instanceof GraphIndexUnavailableError;
    if (!indexUnavailable && tool !== 'impact' && tool !== 'hotspots' && tool !== 'change_plan') throw error;
    const message = error instanceof Error ? error.message : '';
    const queryKind = tool === 'hotspots' ? 'hotspot' : tool.replace('_', ' ');
    const reason = indexUnavailable ? message : /changed|stale|digest|expired|dirtyFingerprint/i.test(message)
      ? `Codebase Memory ${queryKind} evidence is stale for the active checkout`
      : `Codebase Memory could not verify the scoped ${queryKind} query`;
    const publisher = fileURLToPath(new URL('./workflow-fallback.py', import.meta.url));
    const published = spawnSync('python3', [
      publisher, 'codebase_memory', 'serena_or_grep', reason, '--workspace', checkout,
    ], { stdio: 'inherit', timeout: 10_000 });
    if (published.status !== 0) throw new Error('Graph fallback publication failed');
    process.stdout.write('serena_or_grep\n');
    process.exitCode = 75;
  }

}

main().catch((error: unknown) => {
  process.stderr.write(`context-graph-query: ${error instanceof Error ? error.message : 'query failed'}\n`);
  process.exitCode = 1;
});

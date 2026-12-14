import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { bindCodebaseMemoryCli, observeContextGraph, queryContextGraph } from '../bin/context-graph.ts';
import { dispatchGraphTurn } from '../control-plane/openclaw-fleet/graph-dispatch.mjs';
import { prepareGraphCheckpoint } from '../bin/context-graph-checkpoint.ts';
import { claimRepositoryIntegrationWriterLease, createRunState, digest, dispatchReadyTaskInRun, registerDurableTask, saveRunState } from '../bin/orchestration-run-state.ts';
import { captureContextWorktree } from '../bin/context-worktree.ts';

function graphReplies(stdout: string, ids: number[]) {
  const rows = stdout.trimEnd().split('\n').map((line) => JSON.parse(line));
  assert.equal(rows.length, ids.length, 'expected one response per request');
  const replies = new Map(rows.map((row) => {
    assert.equal(row?.jsonrpc, '2.0');
    assert.ok(!Object.hasOwn(row, 'error'), 'unexpected RPC error');
    assert.ok(row.result && typeof row.result === 'object' && !Array.isArray(row.result));
    return [row.id, row] as const;
  }));
  return ids.map((id) => {
    assert.ok(replies.has(id), `missing reply to request ${id}`);
    return replies.get(id);
  });
}

test('graph canary correlates replies and rejects ambiguous evidence', () => {
  const first = { jsonrpc: '2.0', id: 1, result: { value: 'one' } };
  const second = { ...first, id: 2, result: { value: 'two' } };
  const stream = (...rows: unknown[]) => rows.map((row) => JSON.stringify(row)).join('\n') + '\n';
  for (const rows of [
    [first], [first, first], [first, second, first], [first, { ...second, id: '2' }],
    [first, { ...second, jsonrpc: '1.0' }], [first, { ...second, result: null }],
    [first, { ...second, error: { code: -32603, message: 'Internal error' } }],
  ]) assert.throws(() => graphReplies(stream(...rows), [1, 2]), assert.AssertionError);
  assert.deepEqual(graphReplies(stream(second, first), [1, 2]), [first, second]);
});

test('graph stdio handles discovery and rejects unsupported queries without an indexer', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'graph-protocol-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const messages = [
    { id: 1, method: 'initialize', params: {
      protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'fixture', version: '1' },
    } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
    { id: 3, method: 'tools/call', params: {
      name: 'query_checkpoint_graph', arguments: { tool: 'unknown', paths: ['marker.ts'], args: {} },
    } },
    { id: 'after-error', method: 'ping' },
  ];
  const stdout = execFileSync(process.execPath, [
    '--experimental-strip-types', join(import.meta.dirname, '../bin/context-graph-mcp.ts'),
    join(root, 'absent'), join(root, 'state.json'), 'task', 'checkpoint', 'fixture', root,
  ], {
    cwd: root, env: { HOME: root }, encoding: 'utf8', timeout: 15_000,
    input: messages.map((msg) => JSON.stringify({ jsonrpc: '2.0', ...msg })).join('\n') + '\n',
  });
  const replies = stdout.trimEnd().split('\n');
  assert.equal(replies.length, 4);
  const [initialized, listed] = graphReplies(replies.slice(0, 2).join('\n'), [1, 2]);
  assert.equal(initialized.result.protocolVersion, '2025-11-25');
  assert.deepEqual(initialized.result.capabilities.tools, {});
  const [tool] = listed.result.tools;
  assert.equal(listed.result.tools.length, 1);
  assert.equal(tool.name, 'query_checkpoint_graph');
  assert.equal(tool.annotations.readOnlyHint, true);
  assert.deepEqual(tool.inputSchema.properties.tool.enum, ['search_graph', 'trace_path', 'get_architecture']);
  assert.deepEqual(JSON.parse(replies[2]), {
    jsonrpc: '2.0', id: 3, error: { code: -32602, message: 'Unsupported graph query' },
  });
  assert.deepEqual(JSON.parse(replies[3]), { jsonrpc: '2.0', id: 'after-error', result: {} });
});

const binary = process.env.CBM_CANARY_BINARY;
const bubblewrap = process.env.CBM_CANARY_BWRAP;

test('pinned Codebase Memory validates a live query and rejects source changed after indexing', {
  skip: !binary && 'Set CBM_CANARY_BINARY to the verified v0.12.1 artifact',
}, async (t) => {
  assert.ok(binary && isAbsolute(binary));
  // The per-fixture daemon socket needs a short path on macOS.
  const tempParent = process.platform === 'darwin' ? '/private/tmp' : tmpdir();
  const root = mkdtempSync(join(tempParent, 'context-graph-live-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const checkout = join(root, 'fixture');
  const home = join(root, 'home');
  mkdirSync(checkout);
  mkdirSync(home, { mode: 0o700 });
  const source = join(checkout, 'marker.ts');
  writeFileSync(source, [
    'export function graphTerminal() { return 42; }',
    'export function graphLeaf() { return graphTerminal(); }',
    'export function graphMarker() { return graphLeaf(); }',
    'export function graphEntry() { return graphMarker(); }',
    'export const markerContract = ["/api/marker", "MARKER_HOST"];',
    'export function choosePath(value: number) {',
    '  if (value === 1) return 1;',
    '  if (value === 2) return 2;',
    '  if (value === 3) return 3;',
    '  return 0;',
    '}',
  ].join('\n') + '\n');
  writeFileSync(join(checkout, 'marker.test.ts'), [
    "import assert from 'node:assert/strict';",
    "import test from 'node:test';",
    "import { graphMarker } from './marker.ts';",
    'export function checkMarker() { assert.equal(graphMarker(), 41); }',
    "test('graph marker', checkMarker);",
  ].join('\n') + '\n');
  writeFileSync(join(checkout, 'graph_shared.py'), 'def shared_marker():\n    return 42\n');
  writeFileSync(join(checkout, 'graph_consumer.py'), 'from graph_shared import shared_marker\n\nassert shared_marker() == 42\n');
  writeFileSync(join(checkout, 'package.json'), JSON.stringify({
    scripts: { verify: 'node --test broader.test.mjs' },
  }));
  writeFileSync(join(checkout, 'broader.test.mjs'), [
    "import test from 'node:test';",
    "test('broader fixture ran', () => {});",
  ].join('\n') + '\n');
  writeFileSync(join(checkout, '.gitignore'), '.ruflo/fallbacks.jsonl\n');
  const referenceFiles = {
    'docs/adr/0001-release.md': '# Release decision\nRelease [the marker](../../marker.ts).\n',
    'Dockerfile': 'FROM node:22\nCOPY marker.ts /app/marker.ts\n',
    'deploy/service.yml': 'kind: Deployment\nmetadata:\n  name: fixture\nspec:\n  command: [node, marker.ts]\n',
    '.github/workflows/release.yml': 'name: Release\njobs:\n  publish:\n    steps:\n      - run: node marker.ts\n',
    'docs/related.md': 'The old marker.ts.bak mentions graphMarker by name only.\n',
    'api/openapi.yml': 'paths:\n  /api/marker:\n  /api/marker/extra:\n',
  };
  referenceFiles['deploy/service.yml'] += '  env:\n    MARKER_HOST: test.invalid\n    MARKER_HOST_OTHER: unused.invalid\n';
  for (const [path, body] of Object.entries(referenceFiles)) {
    const destination = join(checkout, path);
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, body);
  }

  const options = {
    cwd: checkout,
    env: {
      PATH: process.env.PATH, HOME: home, XDG_CACHE_HOME: home,
      XDG_CONFIG_HOME: home, XDG_DATA_HOME: home, CBM_RUNTIME_DIR: root,
    },
    encoding: 'utf8' as const,
    timeout: 15_000,
  };
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], options);
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture');
  assert.equal(execFileSync(binary, ['--version'], options).trim(), 'codebase-memory-mcp 0.12.1');
  const call = async (tool: string, args: Record<string, unknown>) =>
    JSON.parse(execFileSync(binary, ['cli', '--quiet', '--json', tool, JSON.stringify(args)], options));
  const project = 'live_graph_fixture';
  const indexedWorktree = captureContextWorktree('fixture', checkout);
  const indexed = await call('index_repository', { repo_path: checkout, name: project, mode: 'full' });
  assert.equal(indexed.structuredContent.status, 'indexed');
  const coverage = await call('check_index_coverage', { project, paths: ['marker.ts'], format: 'json' });
  const input: Parameters<typeof queryContextGraph>[0] = {
    indexedWorktree, checkout, repoId: 'fixture', project,
    generation: coverage.structuredContent.metadata.generation,
    paths: ['marker.ts'], tool: 'search_graph', args: { name_pattern: 'graphMarker', limit: 5 },
    call: bindCodebaseMemoryCli(binary, checkout, options.env),
  };
  const time = new Date().toISOString();
  const state = registerDurableTask(createRunState('graph-fixture', 'fixture'), {
    taskId: 'query', taskDigest: digest({ fixture: true }), owner: 'fixture',
  }, time);
  const dispatched = dispatchReadyTaskInRun(state, {
    taskId: 'query', taskDigest: digest({ fixture: true }), workerId: 'fixture', centralOwner: 'fixture',
    objective: 'Check fixture symbol', ownedPaths: ['marker.ts'], acceptance: ['query graph'], now: time,
  });
  const leased = claimRepositoryIntegrationWriterLease(dispatched.state, {
    repository: 'fixture', claimantRunId: state.runId, now: time, ttlMs: 240_000,
  });
  const stateRoot = join(root, 'durable-state');
  mkdirSync(stateRoot, { mode: 0o700 });
  const statePath = join(stateRoot, 'state.json');
  saveRunState(statePath, leased.state);
  const policy = JSON.parse(readFileSync(new URL('../config/instruction-targets.json', import.meta.url), 'utf8'));
  const preparation = {
    ...input, statePath, durableRunId: state.runId, dispatchId: dispatched.execution!.dispatchId,
    attempt: 1, leaseId: leased.lease.leaseId,
    context: {
      taskId: 'query', policyVersion: policy.canonicalPolicy.policyVersion, toolVersions: { cbm: '0.12.1' },
      evidence: [], decisions: [], failedAttempts: [], uncertainties: [], tests: [],
      nextAction: 'Check fixture symbol', expiresAt: new Date(Date.now() + 240_000).toISOString(),
    },
  };
  await assert.rejects(prepareGraphCheckpoint({ ...preparation, attempt: 2 }), /running dispatch/);
  const runId = randomUUID();
  const admissionRoot = join(root, 'admissions');
  mkdirSync(admissionRoot, { mode: 0o700 });
  const gatewaySdk = join(admissionRoot, 'sdk.mjs');
  const promptPath = join(root, 'prompt.md');
  writeFileSync(promptPath, 'Check fixture symbol.');
  writeFileSync(gatewaySdk, `
    import { readFile } from 'node:fs/promises';
    export async function callGatewayFromCli(method, options, params) {
      if (method !== 'agent' || params.message !== 'Check fixture symbol.') throw new Error('Unexpected RPC');
      const record = JSON.parse(await readFile(new URL(params.idempotencyKey + '.json', import.meta.url)));
      if (record.sessionKey !== params.sessionKey) throw new Error('Unexpected dispatch session');
      return { runId: record.runId, checkpointId: record.checkpointId };
    }
  `);
  const request = {
    gatewaySdk, gatewayUrl: 'ws://127.0.0.1:36785', admissionRoot, promptPath, agentId: 'fixture', timeoutSec: 30,
    admission: {
      runId, sessionKey: 'agent:fixture:' + runId, statePath, checkout, repoId: 'fixture',
      durableRunId: state.runId, dispatchId: dispatched.execution!.dispatchId,
      attempt: 1, leaseId: leased.lease.leaseId, taskId: 'query', expiresAt: preparation.context.expiresAt,
    },
    preparation: { binary, project, paths: ['marker.ts'], context: preparation.context },
  };
  const { checkpointId } = await dispatchGraphTurn(request, options.env);
  const preparedState = readFileSync(statePath, 'utf8');
  await assert.rejects(dispatchGraphTurn(request, options.env), { code: 'EEXIST' });
  assert.equal(readFileSync(statePath, 'utf8'), preparedState);
  const projectDatabase = join(home, '.cache/codebase-memory-mcp', project + '.db');
  const runWorker = (args: string[], input?: string) => {
    const workerOptions = { ...options, timeout: 70_000, input };
    if (!bubblewrap) return spawnSync(process.execPath, args, workerOptions);
    return spawnSync(bubblewrap, [
      '--unshare-all', '--die-with-parent', '--new-session',
      '--ro-bind', '/usr', '/usr', '--symlink', 'usr/bin', '/bin',
      '--symlink', 'usr/lib', '/lib', '--symlink', 'usr/lib64', '/lib64',
      '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp',
      '--ro-bind', process.execPath, process.execPath, '--ro-bind', binary, binary,
      '--ro-bind', join(import.meta.dirname, '../bin'), join(import.meta.dirname, '../bin'),
      '--ro-bind', join(import.meta.dirname, '../config'), join(import.meta.dirname, '../config'),
      '--bind', checkout, checkout, '--bind', home, home,
      '--ro-bind', projectDatabase, projectDatabase, '--ro-bind', stateRoot, stateRoot,
      '--chdir', checkout, process.execPath, ...args,
    ], { ...workerOptions, cwd: '/' });
  };
  const runQuery = (checkpointId: string) => runWorker([
    '--experimental-strip-types', join(import.meta.dirname, '../bin/context-graph-query.ts'),
    binary, statePath, 'query', checkpointId, 'fixture',
    checkout, 'search_graph', JSON.stringify({ paths: input.paths, args: input.args }),
  ]);
  const runBinding = () => spawnSync(process.execPath, [
    '--experimental-strip-types', join(import.meta.dirname, '../bin/context-graph-query.ts'),
    '--binding', binary, statePath, 'query', 'fixture', checkout,
  ], options);
  const binding = runBinding();
  assert.equal(binding.status, 0, binding.stderr);
  assert.deepEqual(JSON.parse(binding.stdout), {
    node: process.execPath, binary, statePath, taskId: 'query',
    checkpointId, repoId: 'fixture', checkout: indexedWorktree.worktreeRoot,
  });
  if (process.env.SERENA_CANARY_UVX) {
    const bindingPath = join(root, 'serena-binding.json');
    const receipt = JSON.parse(binding.stdout);
    const command = [join(import.meta.dirname, '../bin/serena-task-rename.py'),
      '--workspace', checkout, '--base', indexedWorktree.commit, '--path', 'graph_shared.py',
      '--symbol', 'shared_marker', '--new-name', 'renamed_marker', '--shared-interface',
      '--owned-path', 'graph_shared.py', '--owned-path', 'graph_consumer.py', '--language-server', 'python',
      '--graph-binding', bindingPath];
    writeFileSync(bindingPath, JSON.stringify({ ...receipt, checkpointId: 'stale-checkpoint' }));
    const validate = ['--check', 'python3', 'graph_consumer.py'];
    const rejected = spawnSync('python3', [...command, '--uvx', join(root, 'must-not-run'), ...validate], { ...options, timeout: 100_000 });
    assert.equal(rejected.status, 75, rejected.stderr || rejected.error?.message);
    assert.equal(rejected.stdout, '');
    assert.match(rejected.stderr, /\[FALLBACK: codebase_memory -> serena_or_grep \| Codebase Memory impact evidence is stale/);
    assert.doesNotMatch(rejected.stderr, /FALLBACK: serena/);
    writeFileSync(bindingPath, binding.stdout);
    const uvxLauncher = join(root, 'serena-uvx');
    const runtimeKeys = ['HOME', 'XDG_CACHE_HOME', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'UV_CACHE_DIR', 'UV_PYTHON_INSTALL_DIR'];
    // Keep the graph store isolated while Serena uses the provisioned offline runtime.
    writeFileSync(uvxLauncher, [
      '#!/usr/bin/env python3', 'import json, os, sys',
      `for key, value in json.loads(${JSON.stringify(JSON.stringify(runtimeKeys.map((key) => [key, process.env[key] ?? null])))}):`,
      '    if value is None: os.environ.pop(key, None)', '    else: os.environ[key] = value',
      `os.execv(${JSON.stringify(process.env.SERENA_CANARY_UVX)}, [${JSON.stringify(process.env.SERENA_CANARY_UVX)}, *sys.argv[1:]])`,
    ].join('\n') + '\n', { mode: 0o700 });
    const edited = spawnSync('python3', [...command, '--uvx', uvxLauncher, ...validate], { ...options, timeout: 120_000 });
    assert.equal(edited.status, 0, edited.stderr || edited.error?.message);
    assert.match(edited.stderr, /Codebase Memory checked graph_shared.py shared_marker/);
    assert.match(edited.stdout, /renamed_marker/);
    assert.match(edited.stdout, /graph_consumer.py/);
    assert.match(readFileSync(join(checkout, 'graph_shared.py'), 'utf8'), /def shared_marker/);
  }
  const fresh = runQuery(checkpointId);
  assert.equal(fresh.status, 0, fresh.stderr || fresh.error?.message);
  assert.match(JSON.stringify(JSON.parse(fresh.stdout).structuredContent), /graphMarker/);

  const runImpact = () => spawnSync(process.execPath, [
    '--experimental-strip-types', join(import.meta.dirname, '../bin/context-graph-query.ts'),
    binary, statePath, 'query', checkpointId, 'fixture', checkout, 'impact',
    JSON.stringify({ paths: ['marker.ts'], args: {
      function_name: 'graphMarker', include_tests: true, code_path: 'marker.ts', references: Object.keys(referenceFiles),
      rename_check: {
        literals: ['/api/marker', 'MARKER_HOST'], contract_paths: ['api/openapi.yml'], infrastructure_paths: ['deploy/service.yml'],
      },
    } }),
  ], { ...options, timeout: 90_000 });
  const hotspots = spawnSync(process.execPath, [
    '--experimental-strip-types', join(import.meta.dirname, '../bin/context-graph-query.ts'),
    binary, statePath, 'query', checkpointId, 'fixture', checkout, 'hotspots',
    JSON.stringify({ paths: ['marker.ts'], args: { min_incoming: 2, min_decisions: 3, typescript_module: process.env.CBM_CANARY_TYPESCRIPT } }),
  ], { ...options, timeout: 90_000 });
  assert.equal(hotspots.status, 0, hotspots.stderr || hotspots.stdout);
  const [module] = JSON.parse(hotspots.stdout).modules;
  assert.equal(module.path, 'marker.ts');
  if (process.env.CBM_CANARY_TYPESCRIPT) {
    assert.equal(module.sourceDecisions, 3);
    assert.equal(module.highDecisionCount, true);
  }
  assert.equal(module.complete, true);
  assert.ok(module.highFanIn.find(({ symbol }: { symbol: string }) => symbol === 'graphMarker'));
  const impact = runImpact();
  assert.equal(impact.status, 0, impact.stderr || impact.stdout || impact.error?.message);
  const impactEvidence = JSON.parse(impact.stdout);
  assert.match(JSON.stringify(impactEvidence.dependencies.structuredContent), /graphMarker/);
  const trace = JSON.stringify(impactEvidence.callPathsAndImpact.structuredContent);
  assert.match(trace, /graphLeaf/);
  assert.match(trace, /graphEntry/);
  const callees = impactEvidence.callPathsAndImpact.structuredContent.callees;
  const terminal = callees.groups.flatMap((group: { rows: unknown[][] }) => group.rows)
    .find((row: unknown[]) => row[callees.cols.indexOf('name')] === 'graphTerminal');
  assert.equal(terminal?.[callees.cols.indexOf('hop')], 2);
  assert.equal(impactEvidence.graphDiagnostics.depth, 2);
  const rename = impactEvidence.renameEvidence;
  assert.deepEqual(rename.source[0].literals.map(({ total }: { total: number }) => total), [1, 1]);
  assert.deepEqual(rename.contracts[0].literals[0], { literal: '/api/marker', lines: [2], total: 1 });
  assert.deepEqual(rename.infrastructure[0].literals[1], { literal: 'MARKER_HOST', lines: [7], total: 1 });
  assert.doesNotMatch(JSON.stringify(rename), /test\.invalid/);
  const symbols = ['graphEntry', 'graphMarker', 'graphLeaf'].map((name) => `${project}.marker.${name}`);
  const planned = runWorker([
    '--experimental-strip-types', join(import.meta.dirname, '../bin/context-graph-query.ts'),
    binary, statePath, 'query', checkpointId, 'fixture', checkout, 'change_plan',
    JSON.stringify({ paths: ['marker.ts'], args: { slices: symbols.map((symbol) => ({ symbol, path: 'marker.ts' })) } }),
  ]);
  assert.equal(planned.status, 0, planned.stderr || planned.stdout || planned.error?.message);
  const plan = JSON.parse(planned.stdout);
  assert.deepEqual(plan.order, [...symbols].reverse());
  assert.deepEqual(plan.dependencies[2].outsideSelection, [`${project}.marker.graphTerminal`]);
  assert.deepEqual(
    impactEvidence.sourceReferences.map(({ path, line, target, graphName }: Record<string, unknown>) => (
      [path, line, target, graphName]
    )), [
      ['docs/adr/0001-release.md', 2, 'marker.ts', 'graphMarker'],
      ['Dockerfile', 2, 'marker.ts', 'graphMarker'],
      ['deploy/service.yml', 5, 'marker.ts', 'graphMarker'],
      ['.github/workflows/release.yml', 5, 'marker.ts', 'graphMarker'],
    ],
  );
  assert.deepEqual(impactEvidence.testPlan.directTests, ['marker.test.ts']);
  const selected = spawnSync('python3', [
    join(import.meta.dirname, '../bin/context-graph-test-run.py'), '--workspace', checkout,
    '--broader-script', 'verify',
  ], { ...options, input: impact.stdout, timeout: 30_000 });
  assert.equal(selected.status, 1, selected.stderr || selected.stdout);
  const [testBanner, testReceipt] = selected.stdout.trim().split('\n');
  assert.equal(testBanner, '[FALLBACK: codebase_memory -> broader_test_suite | Graph-selected tests exited 1]');
  const testOutput = JSON.parse(testReceipt);
  t.after(() => rmSync(testOutput.logs, { force: true, recursive: true }));
  assert.deepEqual(testOutput.statuses, { targeted: 1, broader: 0 });
  assert.match(readFileSync(join(testOutput.logs, 'targeted.log'), 'utf8'), /graph marker/);
  assert.match(readFileSync(join(testOutput.logs, 'broader.log'), 'utf8'), /broader fixture ran/);


  const callMcp = async (includeTrace = false) => {
    const messages = [
      { id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } },
      { method: 'notifications/initialized' },
      { id: 2, method: 'tools/list' },
      { id: 3, method: 'tools/call', params: {
        name: 'query_checkpoint_graph', arguments: {
          tool: 'search_graph', paths: input.paths, args: input.args,
        },
      } },
    ];
    if (includeTrace) for (const [id, args] of [
      [4, { function_name: 'graphEntry', direction: 'outbound' }],
      [5, { function_name: 'graphEntry', direction: 'outbound', depth: 5 }],
    ] as const) messages.push({ id, method: 'tools/call', params: {
      name: 'query_checkpoint_graph', arguments: { tool: 'trace_path', paths: input.paths, args },
    } });
    const mcp = join(import.meta.dirname, '../bin/context-graph-mcp.ts');
    const bindingArgs = [binary, statePath, 'query', checkpointId, 'fixture', checkout];
    const protocolInput = messages.map((msg) => JSON.stringify({ jsonrpc: '2.0', ...msg })).join('\n') + '\n';
    let processResult;
    if (bubblewrap) {
      const endpoint = mkdtempSync(join(root, 'socket-'));
      const socket = join(endpoint, 'graph.sock');
      const broker = spawn(process.execPath, ['--experimental-strip-types', mcp, '--socket', socket, ...bindingArgs], options);
      t.after(() => broker.kill());
      for (let i = 0; !existsSync(socket) && i < 100; i += 1) await delay(30);
      assert.ok(existsSync(socket), 'host graph endpoint did not start');
      processResult = spawnSync(bubblewrap, [
        '--unshare-all', '--die-with-parent', '--new-session',
        '--ro-bind', '/usr', '/usr', '--symlink', 'usr/bin', '/bin',
        '--symlink', 'usr/lib', '/lib', '--symlink', 'usr/lib64', '/lib64',
        '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp',
        '--ro-bind', process.execPath, '/node', '--ro-bind', endpoint, '/graph',
        '--ro-bind', join(import.meta.dirname, '../bin/context-graph-socket.mjs'), '/bridge.mjs',
        '/node', '/bridge.mjs', '/graph/graph.sock',
      ], { ...options, cwd: '/', input: protocolInput, timeout: 70_000 });
    } else {
      processResult = runWorker(['--experimental-strip-types', mcp, ...bindingArgs], protocolInput);
    }
    assert.equal(processResult.status, 0, processResult.stderr || processResult.error?.message);
    return graphReplies(processResult.stdout, includeTrace ? [1, 2, 3, 4, 5] : [1, 2, 3]);
  };
  const mcpFresh = await callMcp(true);
  assert.equal(mcpFresh[0].result.protocolVersion, '2025-03-26');
  assert.deepEqual(mcpFresh[1].result.tools.map((tool: { name: string }) => tool.name), ['query_checkpoint_graph']);
  assert.equal(mcpFresh[1].result.tools[0].annotations.readOnlyHint, true);
  assert.match(JSON.stringify(mcpFresh[2].result.structuredContent), /graphMarker/);
  const defaultTrace = JSON.stringify(mcpFresh[3].result.structuredContent);
  assert.match(defaultTrace, /graphLeaf/);
  assert.doesNotMatch(defaultTrace, /graphTerminal/);
  assert.equal(mcpFresh[4].result.isError, true);
  assert.equal(mcpFresh[4].result.structuredContent, undefined);

  const mismatched = runQuery('stale-checkpoint');
  assert.equal(mismatched.status, 1);
  assert.equal(mismatched.stdout, '');
  assert.match(mismatched.stderr, /checkpoint digest mismatch/);

  writeFileSync(source, 'export function replacementMarker() { return 500; }\n');
  const stale = runQuery(checkpointId);
  assert.equal(stale.status, 1);
  assert.equal(stale.stdout, '');
  assert.match(stale.stderr, /dirtyFingerprint/);
  const staleBinding = runBinding();
  assert.equal(staleBinding.status, 1);
  assert.equal(staleBinding.stdout, '');
  assert.match(staleBinding.stderr, /dirtyFingerprint/);
  const mcpStale = (await callMcp())[2].result;
  assert.equal(mcpStale.isError, true);
  assert.equal(mcpStale.structuredContent, undefined);
  await assert.rejects(queryContextGraph(input), /dirtyFingerprint/);
  await assert.rejects(queryContextGraph({ ...input, indexedWorktree: captureContextWorktree('fixture', checkout) }), /path coverage is incomplete or stale/);
  const impactFallback = runImpact();
  assert.equal(impactFallback.status, 75, impactFallback.stderr);
  const expectedBanner = '[FALLBACK: codebase_memory -> serena_or_grep | Codebase Memory impact evidence is stale for the active checkout]';
  assert.equal(impactFallback.stdout.trim(), `${expectedBanner}\nserena_or_grep`);
  const event = JSON.parse(readFileSync(join(checkout, '.ruflo/fallbacks.jsonl'), 'utf8').trim().split('\n').at(-1)!);
  assert.equal(event.banner, expectedBanner);

  git('add', 'marker.ts');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'replace marker');
  await assert.rejects(observeContextGraph(input), /path coverage is incomplete or stale/);
  const refreshed = await prepareGraphCheckpoint({ ...preparation, previousGeneration: input.generation });
  assert.notEqual(refreshed.checkpointId, checkpointId);
  const observation = await observeContextGraph(input);
  assert.notEqual(observation.graph.generation, input.generation);
  const current = {
    ...input, indexedWorktree: observation.worktree, generation: observation.graph.generation,
    args: { name_pattern: 'replacementMarker|graphMarker', limit: 5 },
  };
  await assert.rejects(queryContextGraph({ ...current, generation: input.generation }), /coverage is incomplete or stale/);
  const result = JSON.stringify(await queryContextGraph(current));
  assert.match(result, /replacementMarker/);
  assert.doesNotMatch(result, /graphMarker/);

  const damagedStore = join(root, 'bad');
  mkdirSync(damagedStore, { mode: 0o700 });
  const damagedOptions = { ...options, env: {
    ...options.env, HOME: damagedStore, XDG_CACHE_HOME: damagedStore,
    XDG_CONFIG_HOME: damagedStore, XDG_DATA_HOME: damagedStore,
  } };
  const refreshedBinding = [binary, statePath, 'query', refreshed.checkpointId, 'fixture', checkout];
  const requestBody = { paths: input.paths, args: current.args };
  const missing = spawnSync(process.execPath, [
    '--experimental-strip-types', join(import.meta.dirname, '../bin/context-graph-query.ts'),
    ...refreshedBinding, 'search_graph', JSON.stringify(requestBody),
  ], damagedOptions);
  const missingNotice = '[FALLBACK: codebase_memory -> serena_or_grep | Codebase Memory index is missing for the active project]';
  assert.equal(missing.status, 75, missing.stderr || missing.error?.message);
  assert.equal(missing.stdout.trim(), `${missingNotice}\nserena_or_grep`);
  const corruptPath = join(damagedStore, '.cache/codebase-memory-mcp', `${project}.db`);
  mkdirSync(dirname(corruptPath), { recursive: true });
  writeFileSync(corruptPath, 'fixture is not a SQLite database\n');
  const corrupt = spawnSync(process.execPath, [
    '--experimental-strip-types', join(import.meta.dirname, '../bin/context-graph-mcp.ts'), ...refreshedBinding,
  ], { ...damagedOptions, timeout: 30_000, input: JSON.stringify({
    jsonrpc: '2.0', id: 1, method: 'tools/call', params: {
      name: 'query_checkpoint_graph', arguments: { tool: 'search_graph', ...requestBody },
    },
  }) + '\n' });
  assert.equal(corrupt.status, 0, corrupt.stderr || corrupt.error?.message);
  const corruptNotice = '[FALLBACK: codebase_memory -> serena_or_grep | Codebase Memory index is corrupt for the active project]';
  assert.deepEqual(graphReplies(corrupt.stdout, [1])[0].result, {
    isError: true, content: [{ type: 'text', text: corruptNotice }], structuredContent: { nextTier: 'serena_or_grep' },
  });
  const journal = readFileSync(join(checkout, '.ruflo/fallbacks.jsonl'), 'utf8').trim().split('\n');
  assert.deepEqual(journal.slice(-2).map((line) => JSON.parse(line).banner), [missingNotice, corruptNotice]);
  assert.match(execFileSync('rg', ['--fixed-strings', 'replacementMarker', '--', 'marker.ts'], options), /replacementMarker/);
  assert.equal(readFileSync(corruptPath, 'utf8'), 'fixture is not a SQLite database\n');
});

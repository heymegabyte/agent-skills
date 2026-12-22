import { prepareGraphCheckpoint } from '../bin/context-graph-checkpoint.ts';
import { claimRepositoryIntegrationWriterLease, createRunState, digest, dispatchReadyTaskInRun, loadRunState, registerDurableTask, releaseRepositoryIntegrationWriterLeaseAtPath, saveRunState } from '../bin/orchestration-run-state.ts';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { directTestCallers, testFilesFromGraph } from '../bin/context-graph-test-candidates.ts';
import { bindCodebaseMemoryCli, GraphIndexUnavailableError, observeContextGraph, queryContextGraph, refreshContextGraph } from '../bin/context-graph.ts';
import { orderedGraphSlices } from '../bin/context-graph-plan.ts';
import { captureContextWorktree } from '../bin/context-worktree.ts';

test('change planning withholds an order for cyclic or incomplete graph evidence', () => {
  const slices = ['a', 'b'].map((name) => ({ symbol: `project.module.${name}`, path: 'module.ts' }));
  const definitions = { total: 2, returned: 2, has_more: false, truncated: false, cols: ['name', 'label'], groups: [{
    qn_prefix: 'project.module', file: 'module.ts', rows: [['a', 'Function'], ['b', 'Function']],
  }] };
  const cycle = slices.map(({ symbol }, index) => ({
    function: symbol, mode: 'calls', direction: 'outbound', callees_total: 1, callees_total_relation: 'eq',
    callees: { cols: ['name', 'hop'], groups: [{ qn_prefix: 'project.module', rows: [[index === 0 ? 'b' : 'a', 1]] }] },
  }));
  const result = orderedGraphSlices(slices, definitions, cycle);
  assert.equal(result.order, null);
  assert.deepEqual(result.cycleAffected, slices.map(({ symbol }) => symbol));
  assert.throws(() => orderedGraphSlices(slices, definitions, [{ ...cycle[0], callees_total: 2 }, cycle[1]]), /incomplete/);
});

function graphFixture(t: import('node:test').TestContext) {
  const checkout = mkdtempSync(join(tmpdir(), 'context-graph-'));
  t.after(() => rmSync(checkout, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args]);
  git('init', '-q');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-qm', 'fixture');
  const indexedWorktree = captureContextWorktree('fixture', checkout);
  return { checkout, indexedWorktree };
}

test('graph guard binds project and rejects wrong roots, stale coverage and generation changes', async (t) => {
  const { checkout, indexedWorktree } = graphFixture(t);
  const calls: string[] = [];
  let root = indexedWorktree.worktreeRoot;
  let freshness = 'metadata_match';
  let changeGenerationAfterQuery = false;
  let traceArgs: Record<string, unknown> | undefined;
  const input: Parameters<typeof queryContextGraph>[0] = {
    checkout, indexedWorktree, repoId: 'fixture', project: 'selected', generation: 'g1',
    paths: ['src/a.ts'], tool: 'trace_path', args: { project: 'untrusted', function_name: 'a' },
    call: async (tool, args) => {
      calls.push(tool);
      assert.equal(args.project, 'selected');
      if (tool === 'index_status') return { structuredContent: { project: 'selected', status: 'ready', root_path: root } };
      if (tool === 'check_index_coverage') return { structuredContent: {
        project: 'selected', path_has_more: false,
        metadata: { generation: changeGenerationAfterQuery && calls.includes('trace_path') ? 'g2' : 'g1', generation_matches: true, hash_records_complete: true },
        paths: [{ requested_path: 'src/a.ts', status: 'no_recorded_issue', freshness }],
      } };
      traceArgs = args;
      return { structuredContent: { callers_total: 1 } };
    },
  };
  assert.deepEqual((await queryContextGraph(input)).structuredContent, { callers_total: 1 });
  assert.deepEqual(traceArgs, {
    project: 'selected', format: 'json', function_name: 'a', depth: 2, limit: 30, max_output_tokens: 1536,
  });
  assert.deepEqual(calls.splice(0), ['index_status', 'check_index_coverage', 'trace_path', 'check_index_coverage']);
  await assert.rejects(queryContextGraph({ ...input, args: { ...input.args, depth: 5 } }), /depth must be an integer from 1 to 4/);
  await assert.rejects(queryContextGraph({ ...input, args: { ...input.args, limit: 31 } }), /limit must be an integer from 1 to 30/);
  await assert.rejects(queryContextGraph({ ...input, args: { ...input.args, max_output_tokens: 1537 } }), /max_output_tokens must be an integer from 1 to 1536/);
  assert.deepEqual(calls, []);
  root = tmpdir();
  await assert.rejects(queryContextGraph(input), /project root mismatch/);
  assert.deepEqual(calls.splice(0), ['index_status']);
  root = indexedWorktree.worktreeRoot;
  freshness = 'metadata_changed';
  await assert.rejects(queryContextGraph(input), /coverage is incomplete or stale/);
  assert.deepEqual(calls.splice(0), ['index_status', 'check_index_coverage']);
  freshness = 'metadata_match';
  changeGenerationAfterQuery = true;
  await assert.rejects(queryContextGraph(input), /coverage is incomplete or stale/);
});

test('graph operations reject invalid paths before dispatch', async (t) => {
  const { checkout, indexedWorktree } = graphFixture(t);
  const input = {
    checkout, repoId: 'fixture', project: 'selected', generation: 'g1', previousGeneration: 'g1',
    tool: 'search_graph' as const, args: {}, indexedWorktree,
    call: async () => assert.fail('invalid scope reached the graph'),
  };
  const invalid = ['/a', '../a', 'src/../a', 'a\\..\\b', 'C:\\a', '\\\\server\\file', 'a\0b', 'C:foo'];
  for (const paths of [...invalid.map((path) => [path]), 'file.ts', [42]]) {
    for (const operation of [queryContextGraph, observeContextGraph, refreshContextGraph]) {
      await assert.rejects(operation({ ...input, paths: paths as string[] }), /bounded relative path coverage/);
    }
  }
});

test('refresh rejects a blank previous generation before dispatch', async (t) => {
  const { checkout } = graphFixture(t);
  await assert.rejects(refreshContextGraph({
    checkout, repoId: 'fixture', project: 'selected', previousGeneration: '  ', paths: ['a.ts'],
    call: async () => assert.fail('invalid baseline reached the graph'),
  }), /baseline generation/);
});

test('only explicit CLI status errors qualify for an index fallback', async (t) => {
  const checkout = mkdtempSync(join(tmpdir(), 'context-graph-cli-'));
  t.after(() => rmSync(checkout, { recursive: true, force: true }));
  const binary = join(checkout, 'fixture');
  const call = bindCodebaseMemoryCli(binary, checkout);
  for (const isError of ['false', true]) {
    const reply = { isError, structuredContent: { error: 'project not found or not indexed' } };
    writeFileSync(binary, `#!/bin/sh\nprintf '%s\\n' '${JSON.stringify(reply)}'\nexit 1\n`, { mode: 0o700 });
    await assert.rejects(call('index_status', {}), (error) =>
      isError === true ? error instanceof GraphIndexUnavailableError : (error as { code?: unknown }).code === 1);
  }
});

const names = Array.from({ length: 13 }, (_, index) => String(index));
function callers(values: string[]) {
  return directTestCallers({ callers_total: values.length, callers_total_relation: 'eq', callers: {
    cols: ['name', 'hop', 'test'],
    groups: [{ qn_prefix: 'suite', rows: values.map(name => [name, 1, true]) }],
  } });
}

test('the caller budget applies after deduplication without truncating coverage', () => {
  assert.equal(callers([...names.slice(0, 12), '0']).length, 12);
  assert.deepEqual(callers(names), []);
});

test('every requested caller needs a test file, including when callers share a file', () => {
  const requested = callers(['1', '2']);
  const lookup = (file: string) => testFilesFromGraph({
    total: 3, returned: 3, has_more: false, truncated: false, cols: ['name', 'label'],
    groups: [
      { qn_prefix: 'suite', file: 'a.test.ts', rows: [['1', 'Function'], ['unrelated', 'Function']] },
      { qn_prefix: 'suite', file, rows: [['2', 'Function']] },
    ],
  }, requested);
  assert.deepEqual(lookup('a.test.ts'), ['a.test.ts']);
  assert.deepEqual(lookup('b.spec.mjs'), ['a.test.ts', 'b.spec.mjs']);
  assert.deepEqual(lookup('source.ts'), []);
});

test('truncated graph results always require broader coverage', () => {
  const table = { cols: ['name', 'hop', 'test'], groups: [
    { qn_prefix: 'suite', file: 'a.test.ts', rows: [['1', 1, true]] },
  ] };
  assert.deepEqual(directTestCallers({ callers: table, truncated: true }), []);
  assert.deepEqual(directTestCallers({ callers: table, callers_total: 2 }), []);
  assert.deepEqual(testFilesFromGraph({ ...table, has_more: true }, ['suite.1']), []);
  assert.deepEqual(testFilesFromGraph({ ...table, truncated: true }, ['suite.1']), []);
});

test('zero dependency counts require a verified empty trace table', () => {
  const slices = [{ symbol: 'app.run', path: 'src.ts' }];
  const group = { qn_prefix: 'app', file: 'src.ts', rows: [['run', 'Method']] };
  const search = {
    total: 1, returned: 1, has_more: false, truncated: false, cols: ['name', 'label'], groups: [group],
  };
  const empty = { cols: ['name', 'hop'], groups: [] };
  const trace = {
    function: 'app.run', mode: 'calls', direction: 'outbound', callees_total: 0, callees_total_relation: 'eq', callees: empty,
  };
  assert.deepEqual(orderedGraphSlices(slices, search, [trace]).order, ['app.run']);
  for (const callees of [null, undefined, {}, { ...empty, groups: [null] },
    { ...empty, cols: ['name', 'name', 'hop'] }, { ...empty, groups: [{ rows: [['other', 1]] }] }]) {
    assert.throws(() => orderedGraphSlices(slices, search, [{ ...trace, callees }]), /incomplete/);
  }
  assert.throws(() => orderedGraphSlices(slices, { ...search, total: 2 }, [trace]), /definitions/);
});

test('partial or ambiguous test evidence never narrows coverage', () => {
  const group = { qn_prefix: 'suite', rows: [['check', 1, true]] };
  const table = { cols: ['name', 'hop', 'test'], groups: [group] };
  const trace = { callers_total: 1, callers_total_relation: 'eq', callers: table };
  assert.deepEqual(directTestCallers(trace), ['suite.check']);
  for (const patch of [
    { callers_total: undefined }, { callers_total_relation: undefined }, { truncated: 'false' },
    { callers: { ...table, cols: ['name', 'hop', 'test', 'test'] } },
    { callers: { ...table, groups: [group, null] } },
    { callers: { ...table, groups: [group, { ...group, rows: [['other', 1, 1]] }] }, callers_total: 2 },
  ]) assert.deepEqual(directTestCallers({ ...trace, ...patch }), []);
  const file = { qn_prefix: 'suite', file: 'a.test.ts', rows: [['check', 'Function']] };
  const search = { cols: ['name', 'label'], groups: [file], total: 1, returned: 1, has_more: false, truncated: false };
  assert.deepEqual(testFilesFromGraph(search, ['suite.check']), ['a.test.ts']);
  for (const patch of [
    { total: 2 }, { has_more: 0 }, { truncated: 'true' },
    { groups: [file, { ...file, file: 'b.test.ts' }], total: 2, returned: 2 },
    { groups: [{ ...file, file: '../a.test.ts' }] },
  ]) assert.deepEqual(testFilesFromGraph({ ...search, ...patch }, ['suite.check']), []);
});

test('graph CLI ignores Git overrides and keeps graph settings', async (t) => {
  const { checkout } = graphFixture(t);
  const binary = join(checkout, 'probe');
  writeFileSync(binary, `#!/bin/sh
test -z "$GIT_DIR$GIT_TRACE$GIT_CONFIG_COUNT" && test "$CBM_HOME" = fixture || exit 2
printf '%s\\n' '{"isError":false}'
`, { mode: 0o700 });
  const env = { ...process.env, GIT_DIR: 'foreign', GIT_TRACE: '1', GIT_CONFIG_COUNT: '1', CBM_HOME: 'fixture' };
  const call = bindCodebaseMemoryCli(binary, checkout, env);
  assert.equal((await call('index_status', {})).isError, false);
  assert.equal(env.GIT_DIR, 'foreign');
  assert.throws(() => bindCodebaseMemoryCli(binary, ''), /checkout/);
});

function checkpointFixture(t: import('node:test').TestContext) {
  const { checkout } = graphFixture(t);
  const root = mkdtempSync(join(tmpdir(), 'checkpoint-state-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const statePath = join(root, 'state.json');
  const now = new Date().toISOString();
  const taskId = 'query';
  const taskDigest = digest({ taskId });
  const state = registerDurableTask(createRunState('graph-fixture', 'fixture'), {
    taskId, taskDigest, owner: 'fixture',
  }, now);
  const dispatched = dispatchReadyTaskInRun(state, {
    taskId, taskDigest, workerId: 'fixture', centralOwner: 'fixture', objective: 'Check fixture symbol',
    ownedPaths: ['marker.ts'], acceptance: ['query graph'], now,
  });
  const leased = claimRepositoryIntegrationWriterLease(dispatched.state, {
    repository: 'fixture', claimantRunId: state.runId, now, ttlMs: 240_000,
  });
  saveRunState(statePath, leased.state);
  const release = () => releaseRepositoryIntegrationWriterLeaseAtPath(statePath, {
    repository: 'fixture', holderRunId: state.runId, leaseId: leased.lease.leaseId, now: new Date().toISOString(),
  });
  const calls: string[] = [];
  const project = 'selected';
  const input: Parameters<typeof prepareGraphCheckpoint>[0] = {
    statePath, checkout, repoId: 'fixture', project, paths: ['marker.ts'], previousGeneration: 'g1',
    durableRunId: state.runId, dispatchId: dispatched.execution!.dispatchId, attempt: 1, leaseId: leased.lease.leaseId,
    context: {
      taskId, policyVersion: 'fixture', toolVersions: { cbm: '0.12.1' }, evidence: [], decisions: ['original'],
      failedAttempts: [], uncertainties: [], tests: [], nextAction: 'Verify', expiresAt: new Date(Date.now() + 480_000).toISOString(),
    },
    call: async (tool) => {
      calls.push(tool);
      if (tool === 'index_status') return { structuredContent: { project, status: 'ready', root_path: checkout } };
      if (tool === 'index_repository') return { structuredContent: { status: 'indexed' } };
      assert.equal(tool, 'check_index_coverage');
      return { structuredContent: {
        project, path_has_more: false, metadata: {
          generation: calls.includes('index_repository') ? 'g2' : 'g1',
          generation_matches: true, hash_records_complete: true, index_mode: 'full',
        },
        paths: [{ requested_path: 'marker.ts', freshness: 'metadata_match', status: 'no_recorded_issue' }],
      } };
    },
  };
  return { input, calls, release, lease: leased.lease, original: leased.state.stateDigest };
}

test('invalid checkpoint requests never reach graph tools', async (t) => {
  const { input, calls, original } = checkpointFixture(t);
  for (const change of [
    { expiresAt: '2000-01-01T00:00:00Z' }, { expiresAt: '2099-02-30T00:00:00Z' },
    { nextAction: '' }, { decisions: ['x'.repeat(32768)] }, { toolVersions: {} },
  ]) {
    await assert.rejects(prepareGraphCheckpoint({ ...input, context: { ...input.context, ...change } }));
    assert.deepEqual(calls, []);
    assert.equal(loadRunState(input.statePath).stateDigest, original);
  }
});

test('revoked writer stops between baseline coverage and graph mutation', async (t) => {
  const { input, calls, release } = checkpointFixture(t);
  const call = input.call;
  input.call = async (tool, args) => {
    const result = await call(tool, args);
    if (tool === 'check_index_coverage' && !calls.includes('index_repository')) release();
    return result;
  };
  await assert.rejects(prepareGraphCheckpoint(input), /state digest mismatch/);
  assert.deepEqual(calls, ['index_status', 'check_index_coverage']);
  assert.equal(loadRunState(input.statePath).integrationWriterLeases[0].status, 'released');
});

test('expiry during an index update stops subsequent graph calls and publication', async (t) => {
  const { input, calls, lease, original } = checkpointFixture(t);
  const call = input.call;
  input.call = async (tool, args) => {
    const result = await call(tool, args);
    if (tool === 'index_repository') t.mock.method(Date, 'now', () => Date.parse(lease.expiresAt));
    return result;
  };
  await assert.rejects(prepareGraphCheckpoint(input), /expired/);
  assert.deepEqual(calls, ['index_status', 'check_index_coverage', 'index_repository']);
  assert.equal(loadRunState(input.statePath).stateDigest, original);
});

test('a valid refresh preserves the original request and clips expiry to the lease', async (t) => {
  const { input, calls, lease } = checkpointFixture(t);
  const { call, statePath } = input;
  input.call = async (tool, args) => {
    input.context.decisions[0] = 'changed';
    input.statePath = join(statePath, 'unrelated');
    input.context.expiresAt = '2000-01-01T00:00:00Z';
    return call(tool, args);
  };
  const result = await prepareGraphCheckpoint(input);
  assert.equal(result.expiresAt, lease.expiresAt);
  const saved = loadRunState(statePath).checkpoints.at(-1)!;
  assert.equal(result.checkpointId, saved.checkpointId);
  assert.deepEqual(saved.context?.decisions, ['original']);
  assert.equal(saved.context?.graph?.generation, 'g2');
  assert.equal(calls.filter((tool) => tool === 'index_repository').length, 1);
});

test('read-only observation respects the shorter context deadline at publication', async (t) => {
  const { input, calls, original } = checkpointFixture(t);
  delete input.previousGeneration;
  const deadline = Date.now() + 60_000;
  input.context.expiresAt = new Date(deadline).toISOString();
  const call = input.call;
  input.call = async (tool, args) => {
    const result = await call(tool, args);
    if (tool === 'check_index_coverage') t.mock.method(Date, 'now', () => deadline);
    return result;
  };
  await assert.rejects(prepareGraphCheckpoint(input), /expired/);
  assert.deepEqual(calls, ['index_status', 'check_index_coverage']);
  assert.equal(loadRunState(input.statePath).stateDigest, original);
  t.mock.restoreAll();
  input.call = call;
  assert.equal((await prepareGraphCheckpoint(input)).expiresAt, input.context.expiresAt);
  assert.ok(!calls.includes('index_repository'));
});

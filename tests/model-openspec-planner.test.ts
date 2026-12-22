import { createLocalDevelopmentRecovery } from '../bin/local-development-recovery.ts';
import { createLocalChangeApproval } from '../bin/local-change-approval.ts';
import { createLocalDevelopmentIntegration } from '../bin/local-development-integration.ts';
import { createDetachedDevelopmentWorktree, listDevelopmentChangedFiles, readCommittedReuseEvidence, snapshotDevelopmentChanges } from '../bin/local-development-worktree.ts';
import { createLocalDeliveryEvidence } from '../bin/local-delivery-evidence.ts';
import type { FrozenContract, NodeExecutionReceipt } from '../bin/swarm-execution-kernel.ts';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { materializeLocalOpenSpec } from '../bin/local-openspec-materializer.ts';
import { strict as assert } from 'node:assert';
import test, { type TestContext } from 'node:test';
import { createHash } from 'node:crypto';
import { createModelOpenSpecCompiler } from '../bin/model-openspec-compiler.ts';
import { issueArchitectAssignment } from '../bin/swarm-execution-kernel.ts';
import { createModelOpenSpecPlanner } from '../bin/model-openspec-planner.ts';
import type { OpenSpecCompilerInput } from '../bin/evidence-gated-orchestrator.ts';

test('assigned architect proposes independent changes before host materialization', async () => {
  const authorityEvidence = 'Fixture host authority';
  const authoritySourceDigest = createHash('sha256').update(authorityEvidence).digest('hex');
  const assign = (changeId: string) => issueArchitectAssignment({
    changeId, architectFamily: 'codex', architectIdentity: 'fixture', assignedBy: 'host',
    authorityEvidence, authoritySourceDigest, assignedAt: '2026-11-25T00:00:00Z',
  }, { digest: authoritySourceDigest });
  const input = { checkout: '/private/checkout', changeId: 'first', assignment: assign('first') } as OpenSpecCompilerInput;
  const change = {
    changeId: 'first', title: 'First', dependsOn: [], ownedPaths: ['src/first.ts'],
    proposal: '# Proposal\n## Why\nProvide predictable results.\n## What Changes\nImplement the fixture behavior.',
    design: '**Architect Role:** assigned\n## Context\nThe fixture needs a bounded change.\n## Goals / Non-Goals\nVerify observable behavior.\n## Decisions\nKeep implementation and tests together.',
    spec: '### Requirement: Normalize input\n#### Scenario: Padded input\nReturn trimmed text.',
    tasks: '- [ ] [first] Normalize input (requirements: Normalize input; scenarios: Padded input)',
  };
  const changes = [change, { ...change, changeId: 'second', ownedPaths: ['src/second.ts'], tasks: change.tasks.replace('[first]', '[second]') }];
  let output = JSON.stringify({ changes: changes.map((draft) => ({ ...draft, provider: 'unapproved', acceptance: ['unapproved'] })) });
  for (const session of [
    { launcher: 'approved:', sessionId: 'fixture' },
    { launcher: 'approved:first second', sessionId: 'fixture' },
    { launcher: 'unapproved:fixture', sessionId: 'fixture' },
    { launcher: 'approved:fixture', sessionId: '  ' },
    { launcher: 'approved:fixture' },
  ]) {
    const unauthorized = createModelOpenSpecPlanner(async () => ({ ...session, output }));
    await assert.rejects(unauthorized(input), /approved architect session/);
  }
  const plan = createModelOpenSpecPlanner(async (assignment, prompt) => {
    assert.equal(assignment, input.assignment);
    assert.ok(!prompt.includes(input.checkout));
    assert.ok(prompt.includes("### Requirement: <requirement>"));
    assert.ok(prompt.includes("End the line at the closing parenthesis"));
    assert.ok(prompt.includes('Every requirement needs at least one nested scenario'));
    return { launcher: 'approved:fixture', sessionId: 'fixture', output };
  });
  const planned = await plan(input);
  assert.equal(planned.launcher, 'approved:fixture');
  assert.equal(planned.sessionId, 'fixture');
  assert.deepEqual(planned.changes, changes.map((draft) => ({
    ...draft, requirements: ['Normalize input'], scenarios: ['Padded input'], traceabilityIds: [draft.changeId],
  })));
  const directApproval = createLocalChangeApproval(() => new Map(changes.map(({ changeId }, index) => [changeId, {
    ownedPaths: ['src'],
    execution: { provider: 'opencode-deepseek', classification: 'bounded', worktree: changeId,
      branch: `swarm/${changeId}`, port: 4120 + index, acceptance: [{ command: 'bun', args: ['test'] }] },
  }])));
  assert.equal((await directApproval(input, planned)).size, 2);
  for (const ownedPaths of [[], ['src/../private'], ['src//file'], ['src/./file'], ['src/file\\nested'], ['src/\0']]) {
    const draft = structuredClone(planned);
    draft.changes[0].ownedPaths = ownedPaths;
    await assert.rejects(directApproval(input, draft), /ownership/);
  }
  await assert.rejects(directApproval(input, { ...planned, changes: [planned.changes[0], planned.changes[0]] }), /authorized change set/);
  let approved = false;
  let writes = 0;
  const compile = createModelOpenSpecCompiler({
    plan,
    approve: createLocalChangeApproval(() => new Map(changes.slice(0, approved ? 2 : 1).map(({ changeId, ownedPaths }, index) => [changeId, {
      ownedPaths,
      execution: { provider: 'opencode-deepseek', classification: 'bounded', worktree: changeId,
        branch: `swarm/${changeId}`, port: 4120 + index, acceptance: [{ command: 'bun', args: ['test'] }] },
    }]))),
    async materialize(checkout, artifacts, sessionId) {
      assert.equal(checkout, input.checkout);
      assert.equal(sessionId, 'fixture');
      assert.equal(artifacts.length, 8);
      for (const draft of changes) {
        const root = `openspec/changes/${draft.changeId}`;
        for (const kind of ['proposal', 'design', 'spec', 'tasks'] as const) {
          const path = kind === 'spec' ? `${root}/specs/${draft.changeId}/spec.md` : `${root}/${kind}.md`;
          const artifact = artifacts.find(entry => entry.path === path);
          assert.ok(artifact, path);
          assert.equal(artifact.kind, kind);
          assert.equal(artifact.content, kind === 'spec' ? '## ADDED Requirements\n\n' + draft.spec : draft[kind]);
          assert.deepEqual(artifact.requirements, ['Normalize input']);
          assert.deepEqual(artifact.scenarios, ['Padded input']);
          assert.deepEqual(artifact.traceabilityIds, [draft.changeId]);
        }
      }
      writes += 1;
      return 'a'.repeat(40);
    },
  });
  await assert.rejects(compile(input), /authorized change set/);
  assert.equal(writes, 0);
  approved = true;
  const compiled = await compile(input);
  assert.equal(writes, 1);
  assert.equal(compiled.materializedRevision, 'a'.repeat(40));
  assert.equal(compiled.nodes[0].id, input.assignment.changeId);
  for (const entry of [compiled, ...(compiled.additionalChanges ?? [])]) {
    assert.equal(entry.nodes.length, 1);
    assert.equal(entry.nodes[0].provider, 'opencode-deepseek');
    assert.deepEqual(entry.nodes[0].acceptance, [{ command: 'bun', args: ['test'] }]);
    assert.equal(entry.nodes[0].id, entry.nodes[0].worktree);
  }
  assert.equal(compiled.additionalChanges?.[0].nodes[0].id, 'second');
  output = JSON.stringify({ changes: [change, { ...changes[1], ownedPaths: ['elsewhere.ts'] }] });
  await assert.rejects(compile(input), /exceeds host file ownership/);
  assert.equal(writes, 1);
  output = JSON.stringify({ changes });
  const improvement = { id: 'follow-up', title: 'Verify cleanup', tasks: [{ id: 'check-cleanup' }] };
  await assert.rejects(plan({
    ...input, admittedImprovements: [improvement] as OpenSpecCompilerInput['admittedImprovements'],
  }), /Admitted improvement follow-up is missing/);
  const admitted = { ...input, admittedImprovements: [improvement] as OpenSpecCompilerInput['admittedImprovements'] };
  const cleanup = {
    ...change,
    spec: change.spec + '\n### Requirement: follow-up — Verify cleanup\n#### Scenario: Delete fixture\nRemove it.',
    tasks: change.tasks + '\n- [ ] [check-cleanup] Remove (requirements: follow-up — Verify cleanup; scenarios: Delete fixture)',
  };
  const draft = (tasks: string, spec = cleanup.spec) => {
    output = JSON.stringify({ changes: [{ ...cleanup, tasks, spec }] });
  };
  draft(cleanup.tasks);
  const valid = await plan(admitted);
  const swapped = cleanup.tasks.replace('[first]', '[temporary]').replace('[check-cleanup]', '[first]').replace('[temporary]', '[check-cleanup]');
  draft(swapped);
  await assert.rejects(plan(admitted), /Admitted improvement follow-up is missing/);
  const injected = createModelOpenSpecCompiler({
    plan: async () => ({ ...valid, changes: [{ ...valid.changes[0], tasks: swapped }] }),
    approve: createLocalChangeApproval(() => new Map([['first', {
      ownedPaths: change.ownedPaths, execution: { provider: 'opencode-deepseek', classification: 'bounded',
        worktree: 'first', branch: 'swarm/first', port: 4120, acceptance: [{ command: 'bun', args: ['test'] }] },
    }]])),
    async materialize() { writes++; },
  });
  await assert.rejects(injected(admitted), /Admitted improvement follow-up is missing/);
  draft(cleanup.tasks.replace('Padded input', 'TEMP').replace('Delete fixture', 'Padded input').replace('TEMP', 'Delete fixture'));
  await assert.rejects(plan(input), /nested scenario/);
  draft(cleanup.tasks.replace('Delete fixture', 'Padded input, Delete fixture'));
  await assert.rejects(plan(input), /unrelated scenario/);
  draft(cleanup.tasks.replace('Delete fixture', 'Padded input'), cleanup.spec + '\n#### Scenario: Padded input');
  await assert.rejects(plan(input), /Scenario is not traced/);
  draft(cleanup.tasks.replace('Delete fixture', 'Padded input, Delete fixture'), cleanup.spec + '\n#### Scenario: Padded input');
  await plan(admitted);
  draft(cleanup.tasks.replace('Normalize input;', 'Normalize input, follow-up — Verify cleanup;').replace('Padded input', 'Padded input, Delete fixture'));
  await plan(admitted);
  draft(cleanup.tasks.replace('[check-cleanup]', '[ ]'));
  await assert.rejects(plan(input), /malformed task/);
  draft(cleanup.tasks.replace('Padded input', 'Padded input, '));
  await assert.rejects(plan(input), /malformed task/);
  draft(cleanup.tasks + '\n- [ ] [unmapped] Missing mapping');
  await assert.rejects(plan(input), /malformed task/);
  draft('~~~~\n' + cleanup.tasks + '\n~~~~');
  await assert.rejects(plan(input), /no semantic traceability/);
  draft(cleanup.tasks, '~~~\n' + cleanup.spec + '\n~~~');
  await assert.rejects(plan(input), /no requirements/);
  draft(cleanup.tasks, cleanup.spec.replace('#### Scenario: Delete fixture', '## Another section\n#### Scenario: Delete fixture'));
  await assert.rejects(plan(input), /not nested/);
  output = JSON.stringify({ changes: [{ ...change, tasks: change.tasks + '.' }] });
  await assert.rejects(plan(input), /no semantic traceability mappings/);
  output = JSON.stringify({ changes: [...changes].reverse() });
  await assert.rejects(plan(input), /start with the assigned change/);
  output = JSON.stringify({ changes: [{ ...change, dependsOn: ['absent'] }] });
  await assert.rejects(plan(input), /unknown dependency absent/);
  output = JSON.stringify({ changes: [change, change] });
  await assert.rejects(plan(input), /duplicate change/);
  output = JSON.stringify({ changes: [{ ...changes[0], dependsOn: ['second'] }, { ...changes[1], dependsOn: ['first'] }] });
  await assert.rejects(plan(input), /Cycle detected/);
  output = JSON.stringify({ changes: [change, { ...changes[1], ownedPaths: ['src'] }] });
  await assert.rejects(plan(input), /Parallel ownership collision/);
  for (const path of ['../outside.ts', '/absolute', 'C:/outside.ts', 'C:outside.ts', 'src//empty', 'src/./file', 'src\\file', 'src/\0']) {
    output = JSON.stringify({ changes: [{ ...change, ownedPaths: [path] }] });
    await assert.rejects(plan(input), /unsafe owned path/);
  }
  assert.equal(writes, 1);
});


// Isolate fixture setup and restore caller settings after each test.
function isolateGit(t: TestContext) {
  const inherited = Object.entries(process.env).filter(([key]) => key.startsWith('GIT_') || key === 'AGENT_SKILLS_MAX_LINKED_WORKTREES');
  for (const [key] of inherited) delete process.env[key];
  const overrides = {
    GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_ALLOW_PROTOCOL: 'file',
    GIT_TERMINAL_PROMPT: '0', AGENT_SKILLS_MAX_LINKED_WORKTREES: '3',
  };
  Object.assign(process.env, overrides);
  t.after(() => {
    for (const key of Object.keys(process.env)) {
      if (key.startsWith('GIT_') || key === 'AGENT_SKILLS_MAX_LINKED_WORKTREES') delete process.env[key];
    }
    Object.assign(process.env, Object.fromEntries(inherited));
  });
}

test('local materializer commits exactly the approved batch and preserves a dirty checkout', async (t) => {
  isolateGit(t);
  const checkout = mkdtempSync(join(tmpdir(), 'openspec-materializer-test-'));
  try {
    const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' }).trim();
    git('init', '-q');
    writeFileSync(join(checkout, 'acceptance.ts'), 'export const expected = true;');
    git('add', 'acceptance.ts');
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', 'Base');
    const base = git('rev-parse', 'HEAD');
    const artifact = { kind: 'proposal' as const, path: 'openspec/changes/first/proposal.md',
      content: '# Fixture\n', requirements: [], scenarios: [], traceabilityIds: [] };
    const materialize = (batch: typeof artifact[], session = 'fixture') =>
      materializeLocalOpenSpec(checkout, batch, session);
    for (const batch of [[], [artifact, artifact], [artifact, { ...artifact, path: 'openspec/changes/first/specs/other/spec.md' }]]) {
      await assert.rejects(materialize(batch), /Invalid OpenSpec materialization batch/);
    }
    await assert.rejects(materialize([artifact], 'two\nlines'), /Invalid OpenSpec materialization batch/);
    assert.equal(git('rev-parse', 'HEAD'), base);
    assert.equal(git('status', '--porcelain'), '');
    writeFileSync(join(checkout, 'unrelated.txt'), 'Keep this');
    await assert.rejects(materializeLocalOpenSpec(checkout, [artifact], 'fixture'), /clean host checkout/);
    assert.equal(git('rev-parse', 'HEAD'), base);
    assert.equal(readFileSync(join(checkout, 'unrelated.txt'), 'utf8'), 'Keep this');
    git('add', 'unrelated.txt');
    await assert.rejects(materialize([artifact]), /clean host checkout/);
    assert.equal(git('show', ':unrelated.txt'), 'Keep this');
    assert.equal(git('rev-parse', 'HEAD'), base);
    git('reset', '-q', 'HEAD', '--', 'unrelated.txt');
    unlinkSync(join(checkout, 'unrelated.txt'));
    const revision = await materializeLocalOpenSpec(checkout, [artifact], 'fixture');
    assert.equal(git('rev-parse', 'HEAD'), revision);
    assert.equal(git('rev-parse', 'HEAD^'), base);
    assert.equal(git('diff', '--name-only', base, revision), artifact.path);
    assert.equal(readFileSync(join(checkout, artifact.path), 'utf8'), artifact.content);
    assert.match(git('log', '-1', '--format=%B'), /Architect-Session: fixture/);
    assert.equal(git('status', '--porcelain'), '');
    const readEvidence = createLocalDeliveryEvidence({ checkout, approvePath: (_, path) => path === artifact.path });
    const review = {
      contract: { nodes: [{ id: 'first' }] } as FrozenContract,
      executions: [{ nodeId: 'first', status: 'integrated', integration: { integratedRevision: revision },
        changedFiles: [artifact.path, 'unrelated.txt'] }] as NodeExecutionReceipt[],
    };
    writeFileSync(join(checkout, artifact.path), 'Uncommitted replacement');
    assert.deepEqual(await readEvidence(review), { [`${revision}:${artifact.path}`]: artifact.content });
    await assert.rejects(readEvidence({ ...review, executions: [] }), /integrated Git commit/);
    const execution = review.executions[0];
    await assert.rejects(readEvidence({ ...review, executions: [{ ...execution, status: 'accepted' }] }), /integrated Git commit/);
    await assert.rejects(readEvidence({ ...review, executions: [{ ...execution, changedFiles: ['acceptance.ts'] }] }), /No approved integrated/);
    const withAcceptance = createLocalDeliveryEvidence({
      checkout, approvePath: (_, path) => path === artifact.path, acceptancePaths: () => ['acceptance.ts'],
    });
    review.contract.frozenBaseRevision = base;
    review.executions[0].sourceDigestAfter = revision;
    execution.integration!.sourceDigest = base;
    await assert.rejects(withAcceptance(review), /bound acceptance commit/);
    execution.integration!.sourceDigest = revision;
    writeFileSync(join(checkout, 'acceptance.ts'), 'Uncommitted replacement');
    assert.equal((await withAcceptance(review))[`acceptance:${revision}:acceptance.ts`], 'export const expected = true;');
    writeFileSync(join(checkout, 'acceptance.ts'), 'export const expected = false;');
    writeFileSync(join(checkout, artifact.path), artifact.content);
    git('add', 'acceptance.ts');
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', 'Change fixture after acceptance');
    review.executions[0].integration!.integratedRevision = git('rev-parse', 'HEAD');
    await assert.rejects(withAcceptance(review), /differs after integration/);
    const withBaseline = createLocalDeliveryEvidence({
      checkout, approvePath: (_, path) => path === 'acceptance.ts', includeBaseline: true,
    });
    const integratedRevision = review.executions[0].integration!.integratedRevision;
    review.executions[0].changedFiles = ['acceptance.ts'];
    assert.deepEqual(await withBaseline(review), {
      [`${base}:acceptance.ts`]: 'export const expected = true;',
      [`${integratedRevision}:acceptance.ts`]: 'export const expected = false;',
    });
    writeFileSync(join(checkout, artifact.path), artifact.content);
    await assert.rejects(materializeLocalOpenSpec(checkout, [artifact], 'fixture'), /artifact already exists/);
  } finally {
    rmSync(checkout, { recursive: true, force: true });
  }
});


test('local integration preserves accepted source across divergent independent workers', async (t) => {
  isolateGit(t);
  const directory = mkdtempSync(join(tmpdir(), 'local-integration-'));
  const checkout = join(directory, 'host');
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  mkdirSync(checkout);
  const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (cwd: string, label: string) => git(cwd, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', label);
  const workers: string[] = [];
  try {
    git(checkout, 'init', '-q');
    writeFileSync(join(checkout, 'fixture.ts'), 'export {};\n');
    git(checkout, 'add', '.');
    commit(checkout, 'Base');
    const base = git(checkout, 'rev-parse', 'HEAD');
    const integrate = createLocalDevelopmentIntegration(checkout);
    const workerCommit = (file: string, content: string) => {
      const worker = createDetachedDevelopmentWorktree(checkout, directory, base).directory;
      workers.push(worker);
      writeFileSync(join(worker, file), content);
      git(worker, 'add', '.');
      commit(worker, file);
      return { worker, revision: git(worker, 'rev-parse', 'HEAD') };
    };
    const first = workerCommit('fixture.ts', 'export const first = true;\n');
    const second = workerCommit('second.ts', 'export const second = true;\n');
    const conflict = workerCommit('fixture.ts', 'export const different = true;\n');
    await assert.rejects(integrate({} as never, first.worker, second.revision, base), /accepted worker HEAD/);
    assert.equal(git(checkout, 'rev-parse', 'HEAD'), base);
    assert.equal((await integrate({} as never, first.worker, first.revision, base)).integratedRevision, first.revision);
    const merged = await integrate({} as never, second.worker, second.revision, base);
    assert.equal(git(checkout, 'rev-parse', 'HEAD^1'), first.revision);
    assert.equal(git(checkout, 'rev-parse', 'HEAD^2'), second.revision);
    assert.equal(merged.sourceDigest, second.revision);
    assert.equal(merged.integratedRevision, git(checkout, 'rev-parse', 'HEAD'));
    for (const [path, accepted] of [['fixture.ts', first.revision], ['second.ts', second.revision]]) {
      assert.equal(git(checkout, 'rev-parse', `HEAD:${path}`), git(checkout, 'rev-parse', `${accepted}:${path}`));
    }
    assert.equal((await integrate({} as never, second.worker, second.revision, base)).integratedRevision, merged.integratedRevision);
    await assert.rejects(integrate({} as never, conflict.worker, conflict.revision, base));
    const preserve = createLocalDevelopmentRecovery(checkout);
    await preserve({} as never, conflict.worker, 'conflicting worker');
    await preserve({} as never, conflict.worker, 'retry preservation');
    git(checkout, 'worktree', 'remove', conflict.worker);
    workers.splice(workers.indexOf(conflict.worker), 1);
    assert.equal(git(checkout, 'rev-parse', `refs/recovery/workers/${conflict.revision}`), conflict.revision);
    assert.equal(git(checkout, 'rev-parse', 'HEAD'), merged.integratedRevision);
    assert.equal(git(checkout, 'status', '--porcelain'), '');
  } finally {
    for (const worker of workers) git(checkout, 'worktree', 'remove', worker);
  }
});

function checkoutPair(t: TestContext) {
  isolateGit(t);
  const root = mkdtempSync(join(tmpdir(), 'local-host-binding-'));
  const host = join(root, 'host');
  const other = join(root, 'other');
  const env = { ...process.env };
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-C', cwd, ...args], { env, encoding: 'utf8', stdio: 'pipe' }).trim();
  git(root, 'init', '-q', host);
  git(host, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '--allow-empty', '-qm', 'base');
  git(root, 'clone', '-q', host, other);
  const base = git(host, 'rev-parse', 'HEAD');
  t.after(() => {
    rmSync(root, { recursive: true, force: true });
  });
  Object.assign(process.env, { GIT_DIR: join(other, '.git'), GIT_WORK_TREE: other, GIT_INDEX_FILE: join(other, '.git', 'index') });
  return { root, host, other, base, git };
}

const proposal = { kind: 'proposal' as const, path: 'openspec/changes/first/proposal.md',
  content: '# Approved\n', requirements: [], scenarios: [], traceabilityIds: [] };

test('publication ignores foreign hook settings and leaves the other clone intact', async (t) => {
  const { host, other, base, git } = checkoutPair(t);
  const revision = await materializeLocalOpenSpec(host, [proposal], 'fixture');
  assert.equal(git(other, 'rev-parse', 'HEAD'), base);
  assert.equal(git(other, 'status', '--porcelain'), '');
  assert.equal(git(host, 'rev-parse', 'HEAD'), revision);
  assert.equal(readFileSync(join(host, proposal.path), 'utf8'), proposal.content);
  assert.equal(process.env.GIT_WORK_TREE, other);
});

test('publication refuses implicit current and parent repositories', async (t) => {
  const { host, base, git } = checkoutPair(t);
  mkdirSync(join(host, 'nested'));
  await assert.rejects(materializeLocalOpenSpec(join(host, 'nested'), [proposal], 'fixture'), /checkout root/);
  const previous = process.cwd();
  try {
    process.chdir(host);
    await assert.rejects(materializeLocalOpenSpec('', [proposal], 'fixture'), /checkout root/);
  } finally {
    process.chdir(previous);
  }
  assert.equal(git(host, 'rev-parse', 'HEAD'), base);
});

test('a shared commit cannot authorize workers from another clone', async (t) => {
  const { host, other, base } = checkoutPair(t);
  await assert.rejects(createLocalDevelopmentIntegration(host)({} as never, other, base, base), /host Git repository/);
  await assert.rejects(createLocalDevelopmentRecovery(host)({} as never, other, 'fixture'), /host Git repository/);
});

test('linked worker allocation, snapshot, integration and evidence ignore the invoking clone', async (t) => {
  const { root, host, other, base, git } = checkoutPair(t);
  const { directory } = createDetachedDevelopmentWorktree(host, root, base);
  process.env.AGENT_SKILLS_MAX_LINKED_WORKTREES = '1';
  assert.throws(() => createDetachedDevelopmentWorktree(host, root, base), /budget reached/);
  writeFileSync(join(directory, 'worker.ts'), 'export {};\n');
  assert.deepEqual(listDevelopmentChangedFiles(directory, base), ['worker.ts']);
  const revision = snapshotDevelopmentChanges(directory, base, ['worker.ts']);
  assert.equal(readCommittedReuseEvidence(directory, revision, ['worker.ts']).excerpts['worker.ts'], 'export {};\n');
  await createLocalDevelopmentRecovery(host)({} as never, directory, 'fixture');
  assert.equal(git(host, 'rev-parse', `refs/recovery/workers/${revision}`), revision);
  const result = await createLocalDevelopmentIntegration(host)({} as never, directory, revision, base);
  assert.equal(result.integratedRevision, revision);
  const evidence = await createLocalDeliveryEvidence({ checkout: host, approvePath: () => true })({
    contract: { nodes: [{ id: 'first' }] } as FrozenContract,
    executions: [{ nodeId: 'first', status: 'integrated', integration: result, changedFiles: ['worker.ts'] }] as NodeExecutionReceipt[],
  });
  assert.equal(evidence[`${revision}:worker.ts`], 'export {};\n');
  assert.equal(git(other, 'rev-parse', 'HEAD'), base);
  assert.equal(git(other, 'worktree', 'list', '--porcelain').split('worktree ').length, 2);
});

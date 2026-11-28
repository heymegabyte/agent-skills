import { createLocalDevelopmentRecovery } from '../bin/local-development-recovery.ts';
import { createLocalChangeApproval } from '../bin/local-change-approval.ts';
import { createLocalDevelopmentIntegration } from '../bin/local-development-integration.ts';
import { createDetachedDevelopmentWorktree } from '../bin/local-development-worktree.ts';
import { createLocalDeliveryEvidence } from '../bin/local-delivery-evidence.ts';
import type { FrozenContract, NodeExecutionReceipt } from '../bin/swarm-execution-kernel.ts';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { materializeLocalOpenSpec } from '../bin/local-openspec-materializer.ts';
import { strict as assert } from 'node:assert';
import test from 'node:test';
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
  const plan = createModelOpenSpecPlanner(async (assignment, prompt) => {
    assert.equal(assignment, input.assignment);
    assert.ok(!prompt.includes(input.checkout));
    assert.ok(prompt.includes("### Requirement: <requirement>"));
    assert.ok(prompt.includes("End the line at the closing parenthesis"));
    assert.ok(prompt.includes('Every requirement needs at least one nested scenario'));
    return { launcher: 'approved:fixture', sessionId: 'fixture', output };
  });
  assert.deepEqual((await plan(input)).changes, changes.map((draft) => ({
    ...draft, requirements: ['Normalize input'], scenarios: ['Padded input'], traceabilityIds: [draft.changeId],
  })));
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
      const emittedSpec = artifacts.find(({ path }) => path === 'openspec/changes/second/specs/second/spec.md');
      assert.match(emittedSpec?.content ?? '', /^## ADDED Requirements\n\n### Requirement:/);
      writes += 1;
    },
  });
  await assert.rejects(compile(input), /authorized change set/);
  assert.equal(writes, 0);
  approved = true;
  const compiled = await compile(input);
  assert.equal(writes, 1);
  assert.equal(compiled.nodes[0].provider, 'opencode-deepseek');
  assert.equal(compiled.additionalChanges?.[0].nodes[0].id, 'second');
  output = JSON.stringify({ changes: [change, { ...changes[1], ownedPaths: ['elsewhere.ts'] }] });
  await assert.rejects(compile(input), /exceeds host file ownership/);
  assert.equal(writes, 1);
  output = JSON.stringify({ changes });
  const improvement = { id: 'follow-up', title: 'Verify cleanup', tasks: [{ id: 'check-cleanup' }] };
  await assert.rejects(plan({
    ...input, admittedImprovements: [improvement] as OpenSpecCompilerInput['admittedImprovements'],
  }), /Admitted improvement follow-up is missing/);
  output = JSON.stringify({ changes: [{ ...change, tasks: change.tasks + '.' }] });
  await assert.rejects(plan(input), /no semantic traceability mappings/);
  output = JSON.stringify({ changes: [change, change] });
  await assert.rejects(plan(input), /duplicate change/);
  output = JSON.stringify({ changes: [{ ...changes[0], dependsOn: ['second'] }, { ...changes[1], dependsOn: ['first'] }] });
  await assert.rejects(plan(input), /Cycle detected/);
  output = JSON.stringify({ changes: [change, { ...changes[1], ownedPaths: ['src'] }] });
  await assert.rejects(plan(input), /Parallel ownership collision/);
  output = JSON.stringify({ changes: [{ ...change, ownedPaths: ['../outside.ts'] }] });
  await assert.rejects(plan(input), /unsafe owned path/);
});


test('local materializer commits exactly the approved batch and preserves a dirty checkout', async () => {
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
    writeFileSync(join(checkout, 'unrelated.txt'), 'Keep this');
    await assert.rejects(materializeLocalOpenSpec(checkout, [artifact], 'fixture'), /clean host checkout/);
    assert.equal(git('rev-parse', 'HEAD'), base);
    assert.equal(readFileSync(join(checkout, 'unrelated.txt'), 'utf8'), 'Keep this');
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
    const withAcceptance = createLocalDeliveryEvidence({
      checkout, approvePath: (_, path) => path === artifact.path, acceptancePaths: () => ['acceptance.ts'],
    });
    review.contract.frozenBaseRevision = base;
    review.executions[0].sourceDigestAfter = revision;
    review.executions[0].integration!.sourceDigest = revision;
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


test('local integration preserves accepted source across divergent independent workers', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'local-integration-'));
  const checkout = join(directory, 'host');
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
    assert.equal((await integrate({} as never, first.worker, first.revision, base)).integratedRevision, first.revision);
    const merged = await integrate({} as never, second.worker, second.revision, base);
    assert.equal(git(checkout, 'rev-parse', 'HEAD^1'), first.revision);
    assert.equal(git(checkout, 'rev-parse', 'HEAD^2'), second.revision);
    assert.equal(merged.sourceDigest, second.revision);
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
    rmSync(directory, { recursive: true, force: true });
  }
});

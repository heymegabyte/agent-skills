import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { compileOperationalChangeTrace, operationalChangeDirectory } from '../bin/compile-operational-change-trace.ts';
import { createRunState, recordExternalDeliveryEdgeInRun, verifyRunState } from '../bin/orchestration-run-state.ts';
import { queryDeliveryTrace } from '../bin/openspec-delivery-compiler.ts';
import { validateDeliveryTraceInstance } from '../bin/validate-delivery-trace.ts';

const root = join(import.meta.dirname, '..');
const schema = JSON.parse(readFileSync(join(root, 'schemas/delivery-trace.schema.json'), 'utf8'));
const ledgerPath = join(operationalChangeDirectory(root), 'delivery-trace.json');
const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8'));

test('operational change ledger covers all requirements and tasks with exact integrated evidence', () => {
  assert.deepEqual(validateDeliveryTraceInstance(schema, ledger), []);
  assert.equal(ledger.records.length, 56);
  assert.equal(new Set(ledger.records.map((record: any) => record.requirement.id)).size, 28);
  assert.equal(ledger.sourceRevision, 'b57f593caa92835d166aa7024944582887bc4ed2');
  assert.deepEqual(ledger.records.filter((record: any) => record.delivery.release.status === 'published').map((record: any) => record.task.id), ['TASK-8.3']);
  assert.deepEqual(ledger.records.filter((record: any) => record.delivery.consumers.some((consumer: any) => consumer.status === 'adopted')).map((record: any) => record.task.id), ['TASK-8.3']);
  assert.equal(ledger.records.some((record: any) => record.delivery.production.status === 'observed'), false);
});

test('checked tasks record path names, passing receipts and matching integration identifiers', () => {
  const taskText = readFileSync(join(operationalChangeDirectory(root), 'tasks.md'), 'utf8');
  const checked = new Set([...taskText.matchAll(/^- \[x\] (\d+\.\d+) /gm)].map((match) => `TASK-${match[1]}`));
  assert.equal(checked.size, 56);
  for (const record of ledger.records.filter((item: any) => checked.has(item.task.id))) {
    assert.equal(record.implementation.state, 'implemented', record.task.id);
    assert.ok(record.implementation.codePaths.length > 0, record.task.id);
    assert.equal(record.implementation.codePaths.some((path: string) => path.includes('task-scopes/')), false, record.task.id);
    assert.equal(record.verification.status, 'pass', record.task.id);
    assert.ok(record.verification.receipts.length > 0, record.task.id);
    assert.equal(record.verification.receipts.every((receipt: any) => receipt.status === 'pass'), true, record.task.id);
    assert.equal(record.integration.status, 'integrated', record.task.id);
    const expected = record.task.id === 'TASK-10.7' ? '743e4185cdf8300c02d29bd5dea6a26a40fb0d1e'
      : record.task.id === 'TASK-8.3' ? '9c95c1b4474c31b9b466d10e6da8861cdfeba2be'
      : ['TASK-8.4', 'TASK-8.5'].includes(record.task.id) ? '01c4b11814d5605bef6f8c921ff05a1f31d1d1f2'
      : record.task.id === 'TASK-8.2' ? '43e1cd10c3cc5bf0b76f06ddcdcd179e511a3295' : record.task.id === 'TASK-10.6' ? '6169d32967677d876488a2268004f8374c5d7f0a' : ['TASK-10.4', 'TASK-10.5'].includes(record.task.id) ? '04490ce5d118939a051b0c6fb51c786bec96c2f9' : 'b57f593caa92835d166aa7024944582887bc4ed2';
    assert.equal(record.integration.integratedCommit, expected, record.task.id);
    assert.equal(record.integration.testedTree, expected, record.task.id);
    assert.equal(record.integration.remote.status, 'observed-main', record.task.id);
    assert.equal(record.integration.remote.observedSha, expected, record.task.id);
  }
});

test('change trace is queryable and preserves only exact blocked and pending tasks', () => {
  assert.equal(queryDeliveryTrace(ledger, { taskId: 'TASK-8.3' }).length, 1);
  assert.equal(queryDeliveryTrace(ledger, { requirementId: 'REQ-OPH-12' }).length > 0, true);
  const release = queryDeliveryTrace(ledger, { taskId: 'TASK-8.3' })[0];
  assert.equal(release.delivery.release.status, 'published');
  assert.equal(release.blockers.length, 0); assert.equal(release.delivery.release.version, '1.0.4');
  assert.deepEqual(release.delivery.release.evidenceIds, ['EVIDENCE:task-8.3-current-release-blocker.json']);
  assert.equal(release.delivery.consumers[0].status, 'adopted');
  assert.equal(release.delivery.consumers[0].resolvedVersion, '1.0.4');
  assert.equal(queryDeliveryTrace(ledger, { taskId: 'TASK-10.7' })[0].blockers.length, 0);
  for (const id of ['TASK-9.3', 'TASK-10.3']) {
    const record = queryDeliveryTrace(ledger, { taskId: id })[0];
    assert.equal(record.blockers.length, 0, id);
    assert.equal(record.verification.status, 'pass', id);
    assert.equal(record.integration.status, 'integrated', id);
  }
});

test('compiler output is reproducible and independent of the mutable review receipt', () => {
  assert.deepEqual(compileOperationalChangeTrace(root, ledger.sourceRevision, schema), ledger);
  assert.equal(JSON.stringify(ledger).includes('task-10.4-architecture-verification-codex.json'), false);
  assert.throws(() => compileOperationalChangeTrace(root, 'a'.repeat(40), schema), /must be integrated main/);
});

test('only the recorded inputs can reproduce the historical trace in either layout', t => {
  const scratch = mkdtempSync(join(tmpdir(), 'operational-replay-'));
  t.after(() => rmSync(scratch, { recursive: true, force: true }));
  execFileSync('git', ['clone', '--quiet', '--shared', '--no-checkout', '--', root, scratch]);
  const change = 'operational-prompt-hydration-workflow';
  const active = join(scratch, 'openspec/changes', change);
  const archived = join(scratch, 'openspec/changes/archive', '2026-11-29-' + change);
  cpSync(operationalChangeDirectory(root), archived, { recursive: true });
  const compile = () => compileOperationalChangeTrace(scratch, ledger.sourceRevision, schema);
  for (const file of [
    'evidence/task-2.1-review.json',
    'evidence/task-8.3-current-release-blocker.json',
    'evidence/task-10.7-current-reconciliation.md',
    'specs/evidence-integrity/spec.md',
    'tasks.md',
  ]) {
    const path = join(archived, file);
    const original = readFileSync(path);
    writeFileSync(path, Buffer.concat([original, Buffer.from('\n')]));
    assert.throws(compile, (error: Error) => error.message.includes(file), file);
    writeFileSync(path, original);
  }
  writeFileSync(join(archived, 'evidence/task-10.4-architecture-verification-codex.json'), '{}');
  assert.deepEqual(compile(), ledger);
  renameSync(archived, active);
  assert.deepEqual(compile(), ledger);
  const release = join(active, 'evidence/task-8.3-current-release-blocker.json');
  const altered = JSON.parse(readFileSync(release, 'utf8'));
  altered.consumer.integratedCommit = 'a'.repeat(40);
  writeFileSync(release, JSON.stringify(altered));
  assert.throws(compile, /task-8.3-current-release-blocker/);
});

test('external delivery edge persists once and resumes idempotently', () => {
  const initial = createRunState('external-edge-test', 'operational-prompt-hydration-workflow');
  const input = { sourceCommit: 'a'.repeat(40), package: '@theme.tools/sdk', publishedVersion: null, consumer: 'fixture-consumer', evidenceRefs: ['EVIDENCE:task-8.3-blocked-release.json'], recordedAt: '2026-11-25T18:30:00.000Z' };
  const first = recordExternalDeliveryEdgeInRun(initial, input);
  const second = recordExternalDeliveryEdgeInRun(first.state, input);
  assert.equal(first.disposition, 'recorded'); assert.equal(second.disposition, 'existing');
  assert.equal(second.state.externalDeliveryEdges.length, 1); assert.equal(second.edge.nextAction, 'observe-published-version'); assert.equal(second.edge.resumable, true);
  assert.doesNotThrow(() => verifyRunState(second.state));
});

test('historical paths distinguish integration from later additions', t => {
  const supplemental = new Map([
    ['TASK-3.4', ['bin/theme-tools-research-rail.ts', '034354cd4e61d62005510c58db7208a3e35c37eb']],
    ['TASK-4.2', ['tests/evidence-gated-orchestrator.test.ts', '04490ce5d118939a051b0c6fb51c786bec96c2f9']],
    ['TASK-6.2', ['bin/swarm-execution-kernel.ts', '04490ce5d118939a051b0c6fb51c786bec96c2f9']],
    ['TASK-6.3', ['bin/swarm-execution-kernel.ts', '04490ce5d118939a051b0c6fb51c786bec96c2f9']],
    ['TASK-10.6', ['openspec/changes/operational-prompt-hydration-workflow/evidence/task-10.6-remote-integration.json',
      '61f41f6938b6ac765ebaafe287fbaa13a08db521']],
  ]);
  const theme = process.env.THEME_TOOLS_CHECKOUT;
  let checked = 0;
  let later = 0;
  for (const record of ledger.records) {
    const { id } = record.task;
    const { integratedCommit, remote } = record.integration;
    const external = id === 'TASK-8.2' || id === 'TASK-8.3';
    const project = external ? 'theme.tools' : 'agent-skills';
    assert.equal(remote.repository, 'https://github.com/heymegabyte/' + project + '.git', id);
    const cwd = external ? theme : root;
    if (!cwd) continue;
    const paths: string[] = record.implementation.codePaths;
    const git = (...args: string[]) => execFileSync('git', ['--no-replace-objects', '--literal-pathspecs', ...args],
      { cwd, encoding: 'utf8' });
    function missing(commit: string) {
      const found = new Set(git('ls-tree', '--full-tree', '--name-only', '-z', commit, '--', ...paths).split('\0'));
      return paths.filter(path => !found.has(path));
    }
    const supplement = supplemental.get(id);
    assert.deepEqual(missing(integratedCommit), supplement ? [supplement[0]] : [], id);
    if (supplement) {
      const [, addition] = supplement;
      git('merge-base', '--is-ancestor', integratedCommit, addition);
      git('merge-base', '--is-ancestor', addition, 'HEAD');
      assert.deepEqual(missing(addition), [], id + ' later evidence');
      later++;
    }
    checked++;
  }
  assert.equal(later, supplemental.size);
  assert.equal(checked, theme ? 56 : 54);
  t.diagnostic(checked + ' task trees checked, ' + later + ' with later evidence' +
    (theme ? '' : '. Set THEME_TOOLS_CHECKOUT to check the two external trees.'));
});

import { operationalChangeDirectory } from '../bin/compile-operational-change-trace.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { buildDurabilityEvaluationReport, verifyDurabilityEvaluationReport } from '../bin/durability-evaluation.ts';
import { digest } from '../bin/orchestration-run-state.ts';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const root = join(import.meta.dirname, '..');
const schema = JSON.parse(readFileSync(join(root, 'schemas', 'durability-evaluation-report.schema.json'), 'utf8'));
const recorded: Report = JSON.parse(readFileSync(join(operationalChangeDirectory(root), 'evidence', 'task-10.2-evaluation.json'), 'utf8'));

test('recorded durability evaluation is schema-valid and reproducible', async () => {
  assert.deepEqual(validateSchemaInstance(schema, recorded), []);
  await verifyDurabilityEvaluationReport(recorded);
  const { evaluationId, ...unsigned } = recorded;
  assert.equal(evaluationId, digest(unsigned));
});

test('every required fault records exact state, ownership, evidence, and next action', () => {
  const expected = ['interruption-resume', 'duplicate-dispatch', 'competing-writers', 'blocked-release', 'remote-main-advance', 'maintenance-recursion'];
  assert.deepEqual(recorded.summary.scenarioIds, expected);
  assert.equal(recorded.summary.total, 6);
  assert.equal(recorded.summary.passed, 6);
  for (const scenario of recorded.scenarios) {
    assert.equal(scenario.status, 'pass', scenario.scenarioId);
    assert.ok(scenario.observations.length > 0, scenario.scenarioId);
    for (const observation of scenario.observations) {
      assert.match(observation.state.stateDigest, /^sha256:[0-9a-f]{64}$/);
      assert.ok(observation.state.checkpointRef);
      assert.ok(observation.ownership.repository);
      assert.ok(observation.evidence.length > 0);
      assert.ok(observation.nextAction.action);
      assert.ok(observation.nextAction.target);
      assert.equal(observation.nextAction.resumable, true);
    }
  }
});

test('fault-specific invariants remain explicit in the ledger', () => {
  const byId = new Map(recorded.scenarios.map((scenario) => [scenario.scenarioId, scenario.observations[0]!] as const));
  assert.equal(byId.get('duplicate-dispatch')!.state.disposition, 'existing-execution');
  assert.deepEqual(byId.get('competing-writers')!.ownership.waitingOwners, ['run-b']);
  assert.match(byId.get('blocked-release')!.state.blockedEdges[0], /release-to-consumer/);
  assert.equal(byId.get('remote-main-advance')!.state.disposition, 'remote-commit-mismatch');
  assert.equal(byId.get('maintenance-recursion')!.state.disposition, 'equivalent-trigger-covered');
  assert.match(byId.get('interruption-resume')!.evidence[0].observation, /only unfinished ready task launched/);
});

type Report = Awaited<ReturnType<typeof buildDurabilityEvaluationReport>>;

test('schema rejects inconsistent summaries and unusable observations', () => {
  const mutations: Record<string, (report: Report) => void> = {
    total: r => { r.summary.total++; },
    passed: r => { r.summary.passed--; },
    failed: r => { r.summary.failed++; },
    order: r => { r.summary.scenarioIds.reverse(); },
    extra: r => { r.scenarios.push(r.scenarios[0]!); },
    duplicate: r => { r.scenarios[1] = r.scenarios[0]!; },
    sequence: r => { r.scenarios[0]!.observations[0]!.sequence++; },
    owner: r => { r.scenarios[0]!.observations[0]!.ownership.activeOwner = ' '; },
    edge: r => { r.scenarios[0]!.observations[0]!.state.blockedEdges = ['']; },
    evidence: r => { r.scenarios[0]!.observations[0]!.evidence[0]!.observation = ' '; },
    resumable: r => { r.scenarios[0]!.observations[0]!.nextAction.resumable = false; },
  };
  for (const [name, mutate] of Object.entries(mutations)) {
    const report: Report = structuredClone(recorded);
    mutate(report);
    assert.ok(validateSchemaInstance(schema, report).length, name);
  }
});

test('fresh replay rejects altered evidence even with a recomputed digest', async () => {
  const mutations: Array<(report: Report) => void> = [
    r => { r.scenarios[0]!.observations[0]!.state.blockedEdges = []; },
    r => { r.scenarios[1]!.observations[0]!.state.disposition = 'launched'; },
    r => { r.scenarios[2]!.observations[0]!.ownership.activeOwner = 'run-b'; },
    r => { r.scenarios[3]!.observations[0]!.evidence[0]!.digest = digest('other'); },
    r => { r.scenarios[4]!.observations[0]!.nextAction.target = 'b'.repeat(40); },
    r => { r.scenarios[5]!.observations[0]!.state.stateDigest = digest('admitted'); },
  ];
  for (const mutate of mutations) {
    const report = structuredClone(recorded);
    mutate(report);
    const { evaluationId, ...unsigned } = report;
    report.evaluationId = digest(unsigned);
    assert.notEqual(report.evaluationId, evaluationId);
    assert.deepEqual(validateSchemaInstance(schema, report), []);
    await assert.rejects(verifyDurabilityEvaluationReport(report), /differs from replay/);
  }
});

test('verifier rejects malformed reports, stale identities and duplicate fault IDs', async () => {
  await assert.rejects(verifyDurabilityEvaluationReport(null), /Invalid durability report/);
  await assert.rejects(verifyDurabilityEvaluationReport({ ...recorded, evaluationId: digest('other') }), /differs from replay/);
  const duplicate = structuredClone(recorded);
  duplicate.scenarios[1]!.scenarioId = duplicate.scenarios[0]!.scenarioId;
  await assert.rejects(verifyDurabilityEvaluationReport(duplicate), /Invalid durability report|differs from replay/);
});

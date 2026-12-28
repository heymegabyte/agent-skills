import { operationalChangeDirectory } from '../bin/compile-operational-change-trace.ts';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const root = join(import.meta.dirname, '..');
const schema = JSON.parse(readFileSync(join(root, 'schemas/product-completeness-review.schema.json'), 'utf8'));
const change = operationalChangeDirectory(root);
const evidence = (name: string) => readFileSync(join(change, 'evidence', name));
const bytes = evidence('task-10.4-product-completeness-review.json');
const receipt = JSON.parse(bytes.toString('utf8'));
const architecture = JSON.parse(evidence('task-10.4-final-architecture-review.json').toString('utf8'));
const digest = (input: string | Buffer) => `sha256:${createHash('sha256').update(input).digest('hex')}`;

interface Assessment {
  domain: string;
  requirement: string;
  status: string;
  findingIds: string[];
}

interface ReviewScope {
  requirementAssessments: Assessment[];
  taskAssessmentGroups: { disposition: string; taskIds: string[] }[];
  scope: { requirements: number; scenarios: number; tasks: number; checkedTasks: number; uncheckedTasks: number };
}

function checkCoverage(review: ReviewScope) {
  const specs = join(change, 'specs');
  const blocked = new Set([
    'delivery-traceability/Shared capabilities reach intended consumers',
    'evidence-integrity/Shared release evidence is dependency closed',
  ]);
  const expected: string[] = [];
  let scenarios = 0;
  for (const domain of readdirSync(specs)) {
    const body = readFileSync(join(specs, domain, 'spec.md'), 'utf8');
    for (const [, name] of body.matchAll(/^### Requirement: (.+)$/gm)) expected.push(`${domain}/${name}`);
    scenarios += [...body.matchAll(/^#### Scenario: /gm)].length;
  }
  assert.equal(scenarios, review.scope.scenarios);
  assert.equal(new Set(expected).size, review.scope.requirements);
  const names = review.requirementAssessments.map(item => `${item.domain}/${item.requirement}`);
  assert.deepEqual(names.slice().sort(), expected.sort());
  for (const [index, item] of review.requirementAssessments.entries()) {
    const external = blocked.has(names[index]);
    assert.equal(item.status, external ? 'blocked' : 'pass', names[index]);
    assert.deepEqual(item.findingIds, external ? ['PC-006'] : [], names[index]);
  }

  // Numbered IDs survived archival. Later checkbox edits describe a different snapshot.
  const tasks = readFileSync(join(change, 'tasks.md'), 'utf8');
  const ids = [...tasks.matchAll(/^- \[[ x]\] (\d+\.\d+) /gm)].map(match => match[1]);
  const pending = new Set<string>(architecture.deliveryTraceAssessment.pendingTaskIds);
  assert.equal(new Set(ids).size, review.scope.tasks);
  assert.equal(pending.size, review.scope.uncheckedTasks);
  assert.equal(ids.filter(id => !pending.has(id)).length, review.scope.checkedTasks);
  const expectedTasks = ids.map(id => {
    const state = ['8.3', '8.4', '8.5'].includes(id) ? 'blocked-consistent'
      : pending.has(id) ? 'pending-consistent' : 'supported';
    return `${id}/${state}`;
  });
  const actualTasks = review.taskAssessmentGroups.flatMap(group =>
    group.taskIds.map(id => `${id}/${group.disposition}`));
  assert.deepEqual(actualTasks.sort(), expectedTasks.sort());
}

test('task 10.4 matches the reviewed requirements, numbered task dispositions and blocker', () => {
  assert.deepEqual(validateSchemaInstance(schema, receipt), []);
  checkCoverage(receipt);
  assert.equal(receipt.verdict.status, architecture.verdict);
  assert.equal(receipt.verdict.archiveReady, false);
  assert.equal(architecture.blockedExternalEdge.state, 'BLOCKED');
  assert.equal(architecture.blockedExternalEdge.taskId, '8.3');
  assert.equal(architecture.blockedExternalEdge.releaseClaimed, false);
  assert.equal(architecture.blockedExternalEdge.consumerAdoptionClaimed, false);
  assert.deepEqual(receipt.findings[0].affected, ['tasks 8.3-8.5', 'shared release and consumer closure']);
});

test('task 10.4 preserves the archived document and agrees with independent review metadata', () => {
  const { reviewer, evidenceSnapshot: snapshot } = receipt;
  const signed = [reviewer.identity, reviewer.signedAt, snapshot.reviewInputDigest].join('|');
  assert.equal(reviewer.signatureDigest, digest(signed));
  // Pin the entire artifact from 6169d329. The metadata checksum alone omits all assessment text.
  assert.equal(digest(bytes), 'sha256:93a92afa962d121b7c3dbf1b50e6ee555e09d28928d4d4cc0c21398ae42206f4');
  const reference = architecture.reviewedEvidence;
  const { runId, ...run } = reference.hostedCi;
  assert.deepEqual(snapshot.hostedCiRun, { id: runId, ...run });
  assert.equal(snapshot.hostedCiRun.headSha, receipt.traceAssessment.reviewedLedger.sourceRevision);
  assert.equal(snapshot.reviewedRevision, snapshot.hostedCiRun.headSha);
  assert.equal(snapshot.agentSkillsRemoteMain, snapshot.reviewedRevision);
  for (const field of ['editableHead', 'agentSkillsRemoteMain', 'themeToolsSourceCommit', 'tasksDigest', 'deliveryTraceDigest']) {
    assert.equal(snapshot[field], reference[field], field);
  }
});

test('task 9 installation evidence leaves the product review installation claim unverified', t => {
  const installation = evidence('task-9.2-installation.json');
  assert.equal(digest(installation), architecture.reviewedEvidence.installationReceiptDigest);
  const observed = JSON.parse(installation.toString('utf8')).source.revision;
  const matrix = JSON.parse(evidence('task-9.4-capability-matrix.json').toString('utf8'));
  assert.equal(observed, matrix.installedSource.revision);
  assert.equal(observed, architecture.installedAndLiveAssessment.explicitCleanInstalledRevision);
  assert.notEqual(observed, receipt.evidenceSnapshot.installedRevision);
  t.diagnostic(`Installation unverified for ${receipt.evidenceSnapshot.installedRevision}. Task 9 observed ${observed}.`);
});

test('invalid snapshot and ambiguous assessment text fail schema validation', () => {
  const bad = [
    { ...receipt, reviewId: 'another-report' },
    { ...receipt, findings: [...receipt.findings, { ...receipt.findings[0], id: 'PC-007' }] },
    { ...receipt, findings: [{ ...receipt.findings[0], kind: 'indirect-proof' }] },
    { ...receipt, verdict: { ...receipt.verdict, basis: '   ' } },
    { ...receipt, evidenceSnapshot: { ...receipt.evidenceSnapshot, hostedCiRun: {
      ...receipt.evidenceSnapshot.hostedCiRun, url: 'https://example.com/other-run',
    } } },
    { ...receipt, evidenceSnapshot: { ...receipt.evidenceSnapshot, releaseBlockerReceipt: 'unrelated.json' } },
  ];
  for (const invalid of bad) assert.ok(validateSchemaInstance(schema, invalid).length);
});

test('count-preserving substitutions and reassigned blockers fail', () => {
  const substituted = structuredClone(receipt);
  substituted.requirementAssessments[0].requirement = 'Another requirement';
  const replacement = structuredClone(receipt);
  replacement.taskAssessmentGroups[0].taskIds[0] = '99.1';
  const moved = structuredClone(receipt);
  const [done, blocked] = moved.taskAssessmentGroups;
  [done.taskIds[0], blocked.taskIds[0]] = [blocked.taskIds[0], done.taskIds[0]];
  const mistaken = structuredClone(receipt);
  mistaken.requirementAssessments[0].findingIds = ['PC-006'];
  const swapped = structuredClone(receipt);
  const assessments = swapped.requirementAssessments;
  [assessments[0], assessments[11]] = [
    { ...assessments[0], status: 'blocked', findingIds: ['PC-006'] },
    { ...assessments[11], status: 'pass', findingIds: [] },
  ];
  for (const altered of [substituted, replacement, moved, mistaken, swapped]) {
    assert.deepEqual(validateSchemaInstance(schema, altered), []);
    assert.throws(() => checkCoverage(altered), assert.AssertionError);
  }
});

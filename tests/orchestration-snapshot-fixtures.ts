import {
  createRunState, digest, dispatchReadyTaskInRun, recordContextCheckpoint,
  recordExternalDeliveryEdgeInRun, registerDurableTask, transitionRun,
} from '../bin/orchestration-run-state.ts';

export function snapshotFixtures() {
  const now = '2026-11-25T12:00:00.000Z';
  const taskDigest = digest({ task: 'a' });
  const initial = createRunState('snapshot', 'checkpoint', [{
    id: 'assumption-a', assumption: 'The sandbox is offline', basis: 'Fixture configuration',
    confidence: 0.9, reversibility: 'reversible', consequence: 'Only use local checks',
    resolutionState: 'accepted-for-progress', correctionScope: 'request', progressAllowed: true,
    evidenceIds: ['fixture:offline'],
  }]);
  const inventory = transitionRun(initial, 'estate-inventory', { inventory: { entries: ['repo'] } }, now);
  const registered = registerDurableTask(inventory, { taskId: 'a', owner: 'worker', taskDigest }, now);
  const context = recordContextCheckpoint(registered, {
    worktree: { repoId: 'repo', worktreeRoot: '/fixture', commit: 'a'.repeat(40), dirtyFingerprint: 'b'.repeat(64) },
    policyVersion: '1', taskId: 'a', toolVersions: { node: '24' },
    graph: { project: 'repo', generation: '1', scope: 'local' },
    evidence: [{ reference: 'artifact:a', sha256: 'c'.repeat(64), complete: true }],
    decisions: [], failedAttempts: [], uncertainties: [], tests: ['test:a'],
    nextAction: 'Check a', expiresAt: '2026-11-26T12:00:00Z',
  }, now);
  const dispatch = dispatchReadyTaskInRun(context, {
    taskId: 'a', workerId: 'worker', taskDigest, centralOwner: 'owner', objective: 'Implement a',
    ownedPaths: ['src/a.ts'], acceptance: ['Test a'], evidenceRefs: ['contract:a'], now,
  }).state;
  const edge = { sourceCommit: 'd'.repeat(40), package: 'example', consumer: 'repo', recordedAt: now };
  const blocked = recordExternalDeliveryEdgeInRun(dispatch, { ...edge, publishedVersion: null }).state;
  const ready = recordExternalDeliveryEdgeInRun(dispatch, { ...edge, publishedVersion: '1.0.0' }).state;
  const invalid = {
    phase: { ...inventory, phaseEvidence: { bogus: inventory.phaseEvidence['estate-inventory'] } },
    phaseValue: { ...inventory, phaseEvidence: { research: 42 } },
    confidence: { ...initial, assumptionLedger: [{ ...initial.assumptionLedger[0], confidence: 2 }] },
    blankIdentity: { ...initial, runId: '  ' },
    extra: { ...initial, constructor: 1 },
    nullUnion: { ...registered, checkpoints: [{ ...registered.checkpoints[0], priorCheckpointId: 1 }] },
    wrongDigest: { ...registered, checkpoints: [{ ...registered.checkpoints[0], priorCheckpointId: 'bad' }] },
    calendar: { ...inventory, receipts: [{ ...inventory.receipts[0], recordedAt: '2026-02-30T00:00:00Z' }] },
    missingOffset: { ...inventory, receipts: [{ ...inventory.receipts[0], recordedAt: '2026-01-01' }] },
    emptyTools: structuredClone(context),
    toolValue: structuredClone(context),
    evidenceHash: structuredClone(context),
    missingReceipt: structuredClone(dispatch),
    tooManyRoles: structuredClone(dispatch),
    contradiction: structuredClone(ready),
    blankVersion: structuredClone(ready),
    nextAction: structuredClone(blocked),
  };
  invalid.emptyTools.checkpoints[1].context!.toolVersions = {};
  invalid.toolValue.checkpoints[1].context!.toolVersions.node = ' ';
  invalid.evidenceHash.checkpoints[1].context!.evidence[0].sha256 = digest('incorrect prefix');
  invalid.missingReceipt.dispatchExecutions[0].status = 'completed';
  const roles = invalid.tooManyRoles.dispatchExecutions[0].brief.concurrentResponsibilities.responsibilities;
  roles.push(roles[0]);
  invalid.contradiction.externalDeliveryEdges[0].status = 'blocked';
  invalid.blankVersion.externalDeliveryEdges[0].publishedVersion = ' ';
  invalid.nextAction.externalDeliveryEdges[0].nextAction = 'verify-consumer-adoption';
  return { valid: { initial, inventory, registered, context, dispatch, blocked, ready }, invalid };
}

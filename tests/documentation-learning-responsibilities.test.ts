import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { issueConcurrentResponsibilityReceipt, planConcurrentResponsibilities, verifyConcurrentResponsibilityReceipts } from '../bin/documentation-learning-responsibilities.ts';
import { completeTaskDispatch, createRunState, digest, dispatchReadyTaskInRun, registerDurableTask } from '../bin/orchestration-run-state.ts';

const sourceRevision = '3333333333333333333333333333333333333333';
const receipt = (kind: 'documentation' | 'learning', status: 'updated' | 'verified-no-change' = 'updated') => issueConcurrentResponsibilityReceipt({ kind, status, targets: [kind === 'documentation' ? 'control-plane/RUNTIME.md' : 'project:control-plane'], evidenceIds: [`EVIDENCE:${kind.toUpperCase()}`], obsoleteGuidanceRemoved: status === 'updated' && kind === 'documentation' ? ['single-receipt completion guidance'] : [], rationale: status === 'updated' ? `${kind} synchronized with behavior` : `review found no ${kind} change`, sourceRevision, recordedAt: '2026-11-25T17:00:00.000Z' });

describe('concurrent documentation and learning responsibilities', () => {
  it('requires both typed receipts for behavioral changes', () => {
    const plan = planConcurrentResponsibilities({ affectedPaths: ['bin/runtime.ts'], documentationPaths: ['control-plane/RUNTIME.md'], learningScope: 'project:control-plane' });
    assert.equal(plan.responsibilities.every((item) => item.applicability === 'required'), true);
    assert.throws(() => verifyConcurrentResponsibilityReceipts(plan, [receipt('documentation')]), /missing learning receipt/);
    assert.doesNotThrow(() => verifyConcurrentResponsibilityReceipts(plan, [receipt('documentation'), receipt('learning')]));
  });

  it('allows explicit verified-no-change receipts but rejects blocked responsibilities', () => {
    const plan = planConcurrentResponsibilities({ affectedPaths: ['schemas/run.json'] });
    assert.doesNotThrow(() => verifyConcurrentResponsibilityReceipts(plan, [receipt('documentation', 'verified-no-change'), receipt('learning', 'verified-no-change')]));
    const { receiptDigest: _oldDigest, ...input } = receipt('learning');
    const blocked = issueConcurrentResponsibilityReceipt({ ...input, status: 'blocked', rationale: 'Learning destination unavailable' });
    assert.throws(() => verifyConcurrentResponsibilityReceipts(plan, [receipt('documentation'), blocked]), /is blocked/);
  });

  it('places concurrent responsibilities in worker briefs and prevents receipt-less completion', () => {
    const taskDigest = digest({ task: 'behavioral' });
    const registered = registerDurableTask(createRunState('run-doc-learning', 'doc-learning'), { taskId: 'behavioral', taskDigest, owner: 'worker' });
    const launched = dispatchReadyTaskInRun(registered, { taskId: 'behavioral', taskDigest, workerId: 'worker', centralOwner: 'integration-writer', objective: 'Change runtime behavior', ownedPaths: ['bin/runtime.ts'], documentationPaths: ['control-plane/RUNTIME.md'], learningScope: 'project:control-plane', acceptance: ['node --test'], now: '2026-11-25T17:00:00.000Z' });
    assert.equal(launched.execution.brief.concurrentResponsibilities.responsibilities.length, 2);
    assert.throws(() => completeTaskDispatch(launched.state, { dispatchId: launched.execution.dispatchId, workerId: 'worker', receiptRef: 'verify:pass', now: '2026-11-25T17:01:00.000Z' }), /documentation receipt/);
    const docs = receipt('documentation');
    const learning = receipt('learning');
    const input = { dispatchId: launched.execution.dispatchId, workerId: 'worker', receiptRef: 'verify:pass',
      documentationReceiptRef: docs.receiptDigest, learningReceiptRef: learning.receiptDigest, now: '2026-11-25T17:01:00.000Z' };
    assert.throws(() => completeTaskDispatch(launched.state, input), /resolved documentation/);
    const records = { [docs.receiptDigest]: docs, [learning.receiptDigest]: learning };
    for (const invalid of [{ ...records, extra: docs }, { ...records, [docs.receiptDigest]: learning },
      { ...records, [docs.receiptDigest]: receipt('documentation', 'verified-no-change') }]) {
      assert.throws(() => completeTaskDispatch(launched.state, { ...input, responsibilityReceipts: invalid }));
    }
    assert.equal(launched.state.dispatchExecutions[0].status, 'running');
    assert.doesNotThrow(() => completeTaskDispatch(launched.state, { ...input, responsibilityReceipts: records }));
  });
});

describe('runtime responsibility boundaries', () => {
  const plan = planConcurrentResponsibilities({ affectedPaths: ['bin/test.ts'], documentationPaths: ['control-plane/RUNTIME.md'], learningScope: 'project:control-plane' });
  const docs = receipt('documentation');
  const learning = receipt('learning');
  const { receiptDigest: _digest, ...payload } = docs;

  it('rejects duplicate results, unplanned targets and unknown statuses', () => {
    const blocked = issueConcurrentResponsibilityReceipt({ ...payload, status: 'blocked' });
    const unrelated = issueConcurrentResponsibilityReceipt({ ...payload, targets: ['other.md'] });
    for (const inputs of [[docs, blocked, learning], [docs, learning, docs], [unrelated, learning]]) {
      assert.throws(() => verifyConcurrentResponsibilityReceipts(plan, inputs));
    }
    for (const change of [{ status: 'pending' }, { kind: 'unknown' }, { recordedAt: '2026-02-30T12:00:00Z' },
      { recordedAt: 'today' }, { targets: [' '] }, { evidenceIds: [null] }, { evidenceIds: new Array(2) },
      { status: 'verified-no-change' }, { sourceRevision: 'x'.repeat(40) }]) {
      assert.throws(() => issueConcurrentResponsibilityReceipt({ ...payload, ...change } as typeof payload));
    }
  });

  it('checks every planned target and rejects tampering and malformed plans', () => {
    const expanded = planConcurrentResponsibilities({ affectedPaths: ['bin/test.ts'], documentationPaths: ['control-plane/RUNTIME.md', 'README.md'], learningScope: 'project:control-plane' });
    assert.throws(() => verifyConcurrentResponsibilityReceipts(expanded, [docs, learning]));
    const both = issueConcurrentResponsibilityReceipt({ ...payload, targets: ['README.md', 'control-plane/RUNTIME.md'] });
    assert.doesNotThrow(() => verifyConcurrentResponsibilityReceipts(expanded, [learning, both]));
    assert.throws(() => verifyConcurrentResponsibilityReceipts(plan, [{ ...docs, rationale: 'changed' }, learning]));
    assert.throws(() => verifyConcurrentResponsibilityReceipts({ ...plan, responsibilities: [] as never }, []));
    const optional = planConcurrentResponsibilities({ affectedPaths: ['readme.md'] });
    assert.doesNotThrow(() => verifyConcurrentResponsibilityReceipts(optional, []));
  });
});

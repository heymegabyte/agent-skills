import { issueConcurrentResponsibilityReceipt } from '../../bin/documentation-learning-responsibilities.ts';

export function fixtureResponsibilities(documentationReceiptRef: string, learningReceiptRef: string, recordedAt: string) {
  const record = (kind: 'documentation' | 'learning') => issueConcurrentResponsibilityReceipt({
    kind, status: 'verified-no-change', targets: [kind === 'documentation' ? 'README.md' : 'project:fixture'],
    evidenceIds: ['test:' + kind], obsoleteGuidanceRemoved: [], rationale: 'Fixture review completed',
    sourceRevision: '3'.repeat(40), recordedAt,
  });
  return {
    documentationReceiptRef, learningReceiptRef,
    responsibilityReceipts: {
      [documentationReceiptRef]: record('documentation'),
      [learningReceiptRef]: record('learning'),
    },
  };
}

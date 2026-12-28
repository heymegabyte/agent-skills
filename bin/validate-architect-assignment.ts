import { digest } from './orchestration-run-state.ts';
import { isRecordedInstant } from './validate-schema-instance.ts';

export const ELIGIBLE_ARCHITECT_FAMILIES = ['claude', 'codex', 'gemini', 'antigravity'] as const;
export interface ArchitectAssignment { assignmentId: string; changeId: string; architectId: string; modelFamily: string; assignedBy: string; authorityEvidence: string; assignedAt: string; status: string; digest: string }
const AUTHORITY_SOURCES = ['host-user-message', 'repository-owner-record', 'approved-governance-record'] as const;
const RECEIPT_FIELDS = [
  'assignmentId', 'changeId', 'architectId', 'modelFamily', 'assignedBy', 'authorityEvidence', 'assignedAt', 'status', 'digest',
] as const satisfies readonly (keyof ArchitectAssignment)[];
export interface TrustedAuthorityEvidence { source: typeof AUTHORITY_SOURCES[number]; changeId: string; assignedBy: string; evidenceDigest: string }

export function validateArchitectAssignment(assignment: ArchitectAssignment, expectedChangeId: string, trusted: TrustedAuthorityEvidence): void {
  if (!assignment || typeof assignment !== 'object' || Array.isArray(assignment)) throw new Error('architect assignment receipt is required');
  if (Object.keys(assignment).length !== RECEIPT_FIELDS.length ||
      !RECEIPT_FIELDS.every(key => Object.prototype.propertyIsEnumerable.call(assignment, key) && typeof assignment[key] === 'string')) {
    throw new Error('invalid architect assignment receipt fields');
  }
  if (!assignment.changeId.trim() || assignment.changeId !== expectedChangeId) throw new Error('architect assignment is not bound to this change');
  if (!(ELIGIBLE_ARCHITECT_FAMILIES as readonly string[]).includes(assignment.modelFamily)) throw new Error('ineligible architect model family');
  if (!assignment.assignmentId.trim() || !assignment.architectId.trim() || !assignment.assignedBy.trim() || !assignment.authorityEvidence.trim()) throw new Error('architect assignment lacks explicit authority evidence');
  if (assignment.status !== 'active' || !isRecordedInstant(assignment.assignedAt)) throw new Error('architect assignment is not active and dated');
  if (!trusted || typeof trusted !== 'object' || Array.isArray(trusted) ||
      !['source', 'changeId', 'assignedBy', 'evidenceDigest'].every(key => Object.hasOwn(trusted, key)) ||
      !AUTHORITY_SOURCES.includes(trusted.source) ||
      trusted.changeId !== expectedChangeId || trusted.assignedBy !== assignment.assignedBy || trusted.evidenceDigest !== digest(assignment.authorityEvidence)) throw new Error('architect assignment lacks matching trusted authority evidence');
  const { digest: suppliedDigest, ...payload } = assignment;
  if (digest(payload) !== suppliedDigest) throw new Error('architect assignment digest mismatch');
}

export function createArchitectAssignment(input: Omit<ArchitectAssignment, 'digest' | 'status'>, trusted: TrustedAuthorityEvidence): ArchitectAssignment {
  const payload = { ...input, status: 'active' };
  const assignment = { ...payload, digest: digest(payload) };
  validateArchitectAssignment(assignment, input.changeId, trusted);
  return assignment;
}

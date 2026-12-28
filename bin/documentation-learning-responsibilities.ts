import { isRecordedInstant } from './validate-schema-instance.ts';
import { createHash } from 'node:crypto';

export interface ConcurrentResponsibility {
  kind: 'documentation' | 'learning';
  applicability: 'required' | 'not-applicable';
  targets: string[];
  acceptance: string[];
}
export interface ConcurrentResponsibilityPlan { behavioralChange: boolean; responsibilities: [ConcurrentResponsibility, ConcurrentResponsibility] }
export interface ConcurrentResponsibilityReceipt {
  kind: 'documentation' | 'learning';
  status: 'updated' | 'verified-no-change' | 'blocked';
  targets: string[];
  evidenceIds: string[];
  obsoleteGuidanceRemoved: string[];
  rationale: string;
  sourceRevision: string;
  recordedAt: string;
  receiptDigest: string;
}

const digest = (value: unknown): string => `sha256:${createHash('sha256').update(JSON.stringify(value, Object.keys(value as object).sort())).digest('hex')}`;
export function planConcurrentResponsibilities(input: { affectedPaths: readonly string[]; behavioralChange?: boolean; documentationPaths?: readonly string[]; learningScope?: string }): ConcurrentResponsibilityPlan {
  const behavioralChange = input.behavioralChange ?? input.affectedPaths.some((path) => /(?:^|\/)(?:src|bin|lib|packages|schemas)\//.test(path) || /\.(?:ts|tsx|js|mjs|py|sh|json)$/.test(path));
  return { behavioralChange, responsibilities: [
    { kind: 'documentation', applicability: behavioralChange ? 'required' : 'not-applicable', targets: [...new Set(input.documentationPaths?.length ? input.documentationPaths : ['nearest canonical skill or control-plane documentation'])], acceptance: ['Update affected guidance or record verified-no-change.', 'Remove guidance made obsolete by the behavior change.', 'Keep executable examples aligned with runtime behavior.'] },
    { kind: 'learning', applicability: behavioralChange ? 'required' : 'not-applicable', targets: [input.learningScope ?? 'scoped learning router'], acceptance: ['Route reusable procedure, project fact, or preference to its canonical destination.', 'Record provenance/confidence/revision or verified-no-change.', 'Reject secrets and private context.'] },
  ] };
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value === value.trim();
}

function list(values: unknown, allowEmpty = false): values is string[] {
  return Array.isArray(values) && (allowEmpty || values.length > 0)
    && [...values].every(text) && new Set(values).size === values.length;
}

type Payload = Omit<ConcurrentResponsibilityReceipt, 'receiptDigest'>;

function validatePayload(input: Payload): void {
  if (!input || !['documentation', 'learning'].includes(input.kind)
    || !['updated', 'verified-no-change', 'blocked'].includes(input.status)
    || !list(input.targets) || !list(input.evidenceIds) || !list(input.obsoleteGuidanceRemoved, true)
    || !text(input.rationale) || !text(input.sourceRevision) || !/^[a-f0-9]{40}$/.test(input.sourceRevision)
    || !text(input.recordedAt) || !isRecordedInstant(input.recordedAt)) {
    throw new Error('Invalid responsibility receipt');
  }
  if (input.status === 'verified-no-change' && input.obsoleteGuidanceRemoved.length) {
    throw new Error('No-change receipt contradicts removals');
  }
}

export function issueConcurrentResponsibilityReceipt(input: Payload): ConcurrentResponsibilityReceipt {
  validatePayload(input);
  const payload: Payload = {
    kind: input.kind, status: input.status, targets: [...input.targets], evidenceIds: [...input.evidenceIds],
    obsoleteGuidanceRemoved: [...input.obsoleteGuidanceRemoved], rationale: input.rationale,
    sourceRevision: input.sourceRevision, recordedAt: input.recordedAt,
  };
  return { ...payload, receiptDigest: digest(payload) };
}

export function verifyConcurrentResponsibilityReceipts(plan: ConcurrentResponsibilityPlan, receipts: readonly ConcurrentResponsibilityReceipt[]): void {
  if (typeof plan?.behavioralChange !== 'boolean' || !Array.isArray(plan.responsibilities)
    || plan.responsibilities.length !== 2 || !Array.isArray(receipts)) throw new Error('Invalid responsibility plan');
  const remaining = new Map<string, ConcurrentResponsibilityReceipt>();
  for (const receipt of receipts) {
    validatePayload(receipt);
    if (remaining.has(receipt.kind)) throw new Error('Duplicate responsibility receipt');
    const { receiptDigest, ...payload } = receipt;
    if (digest(payload) !== receiptDigest) throw new Error('Responsibility receipt digest mismatch');
    if (receipt.status === 'blocked') throw new Error(`${receipt.kind} responsibility is blocked`);
    remaining.set(receipt.kind, receipt);
  }
  for (const kind of ['documentation', 'learning'] as const) {
    const item = plan.responsibilities.find(entry => entry?.kind === kind);
    if (!item || item.applicability !== (plan.behavioralChange ? 'required' : 'not-applicable')
      || !list(item.targets) || !list(item.acceptance)) throw new Error('Invalid responsibility plan');
    if (item.applicability !== 'required') continue;
    const receipt = remaining.get(kind);
    if (!receipt) throw new Error(`missing ${kind} receipt`);
    const placeholder = kind === 'documentation' ? 'nearest canonical skill or control-plane documentation' : 'scoped learning router';
    const generic = item.targets.length === 1 && item.targets[0] === placeholder;
    if (receipt.targets.includes(placeholder) || (!generic && (item.targets.length !== receipt.targets.length
      || item.targets.some(target => !receipt.targets.includes(target))))) {
      throw new Error(`${kind} receipt targets do not match plan`);
    }
    remaining.delete(kind);
  }
  if (remaining.size) throw new Error('Unexpected responsibility receipt');
}

export function verifyResolvedResponsibilities(plan: ConcurrentResponsibilityPlan, input: {
  receiptRef: string;
  documentationReceiptRef?: string;
  learningReceiptRef?: string;
  responsibilityReceipts?: Readonly<Record<string, ConcurrentResponsibilityReceipt>>;
}): void {
  const records = input.responsibilityReceipts ?? {};
  const receipts: ConcurrentResponsibilityReceipt[] = [];
  if (Array.isArray(records) || typeof records !== 'object') throw new Error('Invalid responsibility records');
  for (const kind of ['documentation', 'learning'] as const) {
    const ref = kind === 'documentation' ? input.documentationReceiptRef : input.learningReceiptRef;
    if (ref === undefined && !plan.behavioralChange) continue;
    if (!text(ref) || ref === input.receiptRef || !Object.hasOwn(records, ref)) {
      throw new Error(`completion requires a resolved ${kind} receipt`);
    }
    const receipt = records[ref];
    if (receipt?.kind !== kind || (ref.startsWith('sha256:') && ref !== receipt.receiptDigest)) {
      throw new Error('Mismatched responsibility reference');
    }
    receipts.push(receipt);
  }
  if (Object.keys(records).length !== receipts.length) throw new Error('Unexpected responsibility records');
  verifyConcurrentResponsibilityReceipts(plan, receipts);
}

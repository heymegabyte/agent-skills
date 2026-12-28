import { digest } from './control-plane-contracts.ts';

export const PAPERCLIP_LIFECYCLE_STATES = ['backlog', 'todo', 'in_progress', 'blocked', 'done', 'cancelled', 'dead_lettered'] as const;
export const PAPERCLIP_TERMINAL_STATES = ['done', 'cancelled', 'dead_lettered'] as const;
export type PaperclipLifecycleState = (typeof PAPERCLIP_LIFECYCLE_STATES)[number];

export interface WorkOrigin {
  repository: string;
  changeId: string;
  environment: string;
}

export interface ReconciliationItem {
  id: string;
  title: string;
  status: PaperclipLifecycleState;
  createdAt?: string;
  originKey?: string;
}

export interface DesiredProjection {
  origin: WorkOrigin;
  title: string;
  requestedStatus: PaperclipLifecycleState;
  evidenceIds: string[];
}

export interface ReconciliationPlan {
  schemaVersion: '1.0.0';
  originKey: string;
  correlationId: string;
  idempotencyKey: string;
  action: 'create' | 'update-projection' | 'no-op';
  authoritativeStatus: PaperclipLifecycleState;
  requestedStatus: PaperclipLifecycleState;
  canonicalIssueId?: string;
  duplicateIssueIds: string[];
  conflicts: Array<{ field: 'status'; authoritative: string; requested: string }>;
  evidenceIds: string[];
}

export function stableOriginKey(origin: WorkOrigin): string {
  return `openspec:${origin.repository}:${origin.changeId}:${origin.environment}`;
}

export function buildReconciliationPlan(existing: readonly ReconciliationItem[], desired: DesiredProjection): ReconciliationPlan {
  const originKey = stableOriginKey(desired.origin);
  const marker = `[openspec:${desired.origin.repository}:${desired.origin.changeId}]`;
  const matches = existing.filter((item) => item.originKey === originKey || item.title.includes(marker));
  const sorted = [...matches].sort((a, b) => {
    const time = Date.parse(a.createdAt ?? '') - Date.parse(b.createdAt ?? '');
    return Number.isFinite(time) && time !== 0 ? time : a.id.localeCompare(b.id);
  });
  const canonical = sorted[0];
  const authoritativeStatus = canonical?.status ?? desired.requestedStatus;
  const conflicts = canonical && canonical.status !== desired.requestedStatus
    ? [{ field: 'status' as const, authoritative: canonical.status, requested: desired.requestedStatus }]
    : [];
  const identity = { originKey, title: desired.title, requestedStatus: desired.requestedStatus };
  return {
    schemaVersion: '1.0.0',
    originKey,
    correlationId: digest({ originKey, evidenceIds: [...desired.evidenceIds].sort() }),
    idempotencyKey: digest(identity),
    action: canonical ? (canonical.title === desired.title && conflicts.length === 0 && sorted.length === 1 ? 'no-op' : 'update-projection') : 'create',
    authoritativeStatus,
    requestedStatus: desired.requestedStatus,
    canonicalIssueId: canonical?.id,
    duplicateIssueIds: sorted.slice(1).map((item) => item.id),
    conflicts,
    evidenceIds: [...new Set(desired.evidenceIds)].sort(),
  };
}

export interface ExecutionTerminalRecord {
  runId: string;
  issueId: string;
  status: 'succeeded' | 'failed' | 'cancelled' | 'blocked' | 'dead-lettered';
  accountingStatus: 'settled' | 'released' | 'pending' | 'unpriced';
  evidenceIds: string[];
  finishedAt: string;
}

export function validateTerminalRecord(record: ExecutionTerminalRecord): void {
  if (!record.runId || !record.issueId || record.evidenceIds.length === 0) throw new Error('terminal record requires identity and evidence');
  if (Number.isNaN(Date.parse(record.finishedAt))) throw new Error('terminal record requires a valid finishedAt');
  if (record.status === 'succeeded' && !['settled', 'released'].includes(record.accountingStatus)) throw new Error('successful execution requires accounting closure');
  if (record.status === 'cancelled' && record.accountingStatus === 'pending') throw new Error('cancelled execution cannot retain pending accounting');
}

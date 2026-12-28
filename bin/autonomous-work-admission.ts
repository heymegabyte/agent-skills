import { DatabaseSync } from 'node:sqlite';

import { z } from 'zod';
import { isRecordedInstant } from './validate-schema-instance.ts';

export type WorkClass = 'committed' | 'repair' | 'optional';
export interface WorkCandidate {
  id: string;
  companyId: string;
  projectId: string;
  agentId: string;
  provider: string;
  repository: string;
  class: WorkClass;
  priority: number;
  expectedValue: number;
  urgency: number;
  risk: number;
  estimatedCost: number;
  dependencyReadiness: number;
  capacityFit: number;
  deadlineAt?: string;
  verification: number;
  novelty: number;
  reversibility: number;
  evidence: number;
  createdAt: string;
  protectedEffect?: 'auth-security' | 'payments' | 'destructive-operation' | 'external-authority';
  authorityEvidence?: string;
  riskReviewEvidence?: string[];
}
export interface AdmissionLimits {
  company: number;
  project: number;
  agent: number;
  provider: number;
  repository: number;
}
export interface ReliabilityState {
  incident: boolean;
  errorBudgetBurn: number;
  burnThreshold: number;
}
export interface AdmissionExplanation {
  admitted: boolean;
  score: number;
  reason: string;
  expansionAllowed: boolean;
}

const text = z
  .string()
  .min(1)
  .refine((v) => v === v.trim() && !v.includes('\0'));
const instant = z.string().refine(isRecordedInstant);
const unit = z.number().min(0).max(1);
const amount = z.number().finite().nonnegative();
const count = amount.int().safe();
const identity = z.object({
  companyId: text,
  projectId: text,
  agentId: text,
  provider: text,
  repository: text,
});
const work = identity
  .extend({
    id: text,
    class: z.enum(['committed', 'repair', 'optional']),
    priority: amount,
    expectedValue: unit,
    urgency: amount,
    risk: unit,
    estimatedCost: amount,
    dependencyReadiness: unit,
    capacityFit: unit,
    verification: unit,
    novelty: unit,
    reversibility: unit,
    evidence: unit,
    createdAt: instant,
    deadlineAt: instant.optional(),
    protectedEffect: z
      .enum(['auth-security', 'payments', 'destructive-operation', 'external-authority'])
      .optional(),
    authorityEvidence: text.optional(),
    riskReviewEvidence: z.array(text).optional(),
  })
  .strict();
const reliabilityPolicy = z.object({
  incident: z.boolean(),
  errorBudgetBurn: amount,
  burnThreshold: amount,
});
const capacity = z.object({
  company: count,
  project: count,
  agent: count,
  provider: count,
  repository: count,
});
const approvals = new WeakMap<AdmissionExplanation, string>();

function authorized(item: WorkCandidate) {
  return (
    !item.protectedEffect || Boolean(item.authorityEvidence && item.riskReviewEvidence?.length)
  );
}
export function score(candidate: WorkCandidate, now: string): number {
  work.parse(candidate);
  instant.parse(now);
  const deadline = candidate.deadlineAt
    ? Math.max(0, 1 - Math.max(0, Date.parse(candidate.deadlineAt) - Date.parse(now)) / 86_400_000)
    : 0;
  const ageBoost = Math.min(
    200,
    Math.max(0, Date.parse(now) - Date.parse(candidate.createdAt)) / 86_400_000,
  );
  const commitment =
    candidate.class === 'committed' ? 1000 : candidate.class === 'repair' ? 900 : 0;
  return (
    commitment +
    ageBoost +
    candidate.priority * 10 +
    candidate.expectedValue * 8 +
    candidate.urgency * 6 +
    deadline * 8 +
    candidate.dependencyReadiness * 5 +
    candidate.capacityFit * 4 +
    candidate.verification * 5 -
    candidate.risk * 7 -
    candidate.estimatedCost * 3
  );
}
export function expansionAllowed(candidate: WorkCandidate, reliability: ReliabilityState): boolean {
  return (
    work.safeParse(candidate).success &&
    authorized(candidate) &&
    reliabilityPolicy.safeParse(reliability).success &&
    !reliability.incident &&
    reliability.errorBudgetBurn < reliability.burnThreshold &&
    candidate.evidence >= 0.8 &&
    candidate.expectedValue >= 0.7 &&
    candidate.novelty >= 0.6 &&
    candidate.reversibility >= 0.7 &&
    candidate.verification >= 0.8
  );
}

function clock(now: string) {
  const iso = new Date(instant.parse(now)).toISOString();
  if (iso.length !== 24) throw new RangeError('Unsupported clock');
  return iso;
}
function leaseWindow(owner: string, now: string, leaseMs: number) {
  text.parse(owner);
  const start = clock(now);
  const until = clock(new Date(Date.parse(start) + count.positive().parse(leaseMs)).toISOString());
  return { start, until };
}

export class DurableWorkLedger {
  readonly db: DatabaseSync;
  constructor(db: DatabaseSync) {
    this.db = db;
    db.exec(`CREATE TABLE IF NOT EXISTS work_items(id TEXT PRIMARY KEY, payload TEXT NOT NULL, state TEXT NOT NULL, score REAL NOT NULL, explanation TEXT NOT NULL, lease_owner TEXT, lease_until TEXT, attempts INTEGER NOT NULL DEFAULT 0, acknowledged_at TEXT);
      CREATE TABLE IF NOT EXISTS work_outbox(event_id TEXT PRIMARY KEY, work_id TEXT NOT NULL, kind TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending', lease_owner TEXT, lease_until TEXT, acknowledged_at TEXT);
      CREATE INDEX IF NOT EXISTS work_ready ON work_items(state, score DESC);`);
  }

  private transaction<T>(action: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = action();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
  enqueue(candidate: WorkCandidate, explanation: AdmissionExplanation): boolean {
    const approval = approvals.get(explanation);
    const parsed = work.safeParse(candidate);
    if (!approval || !parsed.success || JSON.stringify(parsed.data) !== approval) return false;
    const id = parsed.data.id;
    return this.transaction(() => {
      const changed =
        this.db
          .prepare(
            `INSERT INTO work_items(id,payload,state,score,explanation) VALUES(?,?,'queued',?,?) ON CONFLICT(id) DO NOTHING`,
          )
          .run(id, approval, explanation.score, JSON.stringify(explanation)).changes === 1;
      if (changed)
        this.db
          .prepare(`INSERT INTO work_outbox(event_id,work_id,kind) VALUES(?,?,'work.queued')`)
          .run(`queued:${id}`, id);
      return changed;
    });
  }
  lease(owner: string, now: string, leaseMs: number): WorkCandidate | undefined {
    const { start, until } = leaseWindow(owner, now, leaseMs);
    return this.transaction(() => {
      const row = this.db
        .prepare(
          `SELECT id,payload FROM work_items WHERE (state='queued' OR (state='leased' AND lease_until <= ?))
           AND json_type(explanation,'$.admitted')='true' ORDER BY score DESC,id LIMIT 1`,
        )
        .get(start);
      if (!row) return;
      const item = work.parse(JSON.parse(z.string().parse(row.payload)));
      if (item.id !== row.id || !authorized(item)) throw new Error('Invalid stored work');
      this.db
        .prepare(
          `UPDATE work_items SET state='leased',lease_owner=?,lease_until=?,attempts=attempts+1 WHERE id=?`,
        )
        .run(owner, until, item.id);
      return item;
    });
  }
  acknowledge(id: string, owner: string, now = new Date().toISOString()): void {
    const at = clock(now);
    this.db
      .prepare(
        `UPDATE work_items SET state='acknowledged',acknowledged_at=?,lease_owner=NULL,lease_until=NULL WHERE id=? AND state='leased' AND lease_owner=? AND lease_until>?`,
      )
      .run(at, id, text.parse(owner), at);
  }
  cancel(id: string): void {
    this.transaction(() => {
      const cancelled = this.db
        .prepare(
          `UPDATE work_items SET state='cancelled',lease_owner=NULL,lease_until=NULL WHERE id=? AND state!='acknowledged'`,
        )
        .run(id);
      if (cancelled.changes)
        this.db
          .prepare(
            `UPDATE work_outbox SET state='cancelled',lease_owner=NULL,lease_until=NULL WHERE work_id=? AND state!='acknowledged'`,
          )
          .run(id);
    });
  }
  replay(id: string, now = new Date().toISOString()): void {
    this.db
      .prepare(
        `UPDATE work_items SET state='queued',lease_owner=NULL,lease_until=NULL WHERE id=? AND state='leased' AND lease_until<=?`,
      )
      .run(id, clock(now));
  }
  inspect(): Array<{
    id: string;
    state: string;
    score: number;
    explanation: AdmissionExplanation;
    attempts: number;
  }> {
    return this.db
      .prepare('SELECT id,state,score,explanation,attempts FROM work_items ORDER BY score DESC,id')
      .all()
      .map((row) => ({
        id: text.parse(row.id),
        state: text.parse(row.state),
        score: z.number().finite().parse(row.score),
        attempts: count.parse(row.attempts),
        explanation: JSON.parse(z.string().parse(row.explanation)),
      }));
  }
  leaseOutbox(
    owner: string,
    now: string,
    leaseMs: number,
    limit = 25,
  ): Array<{ eventId: string; workId: string; kind: string }> {
    const { start, until } = leaseWindow(owner, now, leaseMs);
    count.positive().parse(limit);
    return this.transaction(() => {
      const rows = this.db
        .prepare(
          `SELECT event_id,work_id,kind,payload FROM work_outbox o JOIN work_items w ON w.id=o.work_id
           WHERE (o.state='pending' OR (o.state='leased' AND o.lease_until<=?))
           AND w.state!='cancelled' AND json_type(w.explanation,'$.admitted')='true'
           ORDER BY event_id LIMIT ?`,
        )
        .all(start, limit);
      const update = this.db.prepare(
        `UPDATE work_outbox SET state='leased',lease_owner=?,lease_until=? WHERE event_id=?`,
      );
      return rows.map((row) => {
        const eventId = text.parse(row.event_id);
        const item = work.parse(JSON.parse(z.string().parse(row.payload)));
        if (item.id !== row.work_id || !authorized(item)) throw new Error('Invalid stored work');
        update.run(owner, until, eventId);
        return { eventId, workId: text.parse(row.work_id), kind: text.parse(row.kind) };
      });
    });
  }
  acknowledgeOutbox(eventId: string, owner: string, now = new Date().toISOString()): void {
    const at = clock(now);
    this.db
      .prepare(
        `UPDATE work_outbox SET state='acknowledged',acknowledged_at=?,lease_owner=NULL,lease_until=NULL WHERE event_id=? AND state='leased' AND lease_owner=? AND lease_until>?`,
      )
      .run(at, eventId, text.parse(owner), at);
  }
  replayOutbox(eventId: string, now = new Date().toISOString()): void {
    this.db
      .prepare(
        `UPDATE work_outbox SET state='pending',lease_owner=NULL,lease_until=NULL WHERE event_id=? AND state='leased' AND lease_until<=?`,
      )
      .run(eventId, clock(now));
  }
}

export function admit(
  candidate: WorkCandidate,
  active: WorkCandidate[],
  limits: AdmissionLimits,
  reliability: ReliabilityState,
  now: string,
): AdmissionExplanation {
  const invalid = {
    admitted: false,
    score: 0,
    reason: 'invalid-admission-input',
    expansionAllowed: false,
  };
  const parsed = work.safeParse(candidate);
  if (
    !parsed.success ||
    !instant.safeParse(now).success ||
    !capacity.safeParse(limits).success ||
    !reliabilityPolicy.safeParse(reliability).success ||
    !z.array(identity).safeParse(active).success
  )
    return invalid;
  candidate = parsed.data;
  const candidateScore = score(candidate, now);
  if (!Number.isFinite(candidateScore)) return invalid;
  const expansion = expansionAllowed(candidate, reliability);
  if (!authorized(candidate))
    return {
      admitted: false,
      score: candidateScore,
      reason: `protected-effect-blocked:${candidate.protectedEffect}:authority-and-risk-review-required`,
      expansionAllowed: false,
    };
  if (candidate.class === 'optional' && !expansion)
    return {
      admitted: false,
      score: candidateScore,
      reason:
        reliability.incident || reliability.errorBudgetBurn >= reliability.burnThreshold
          ? 'reliability-pressure-pauses-expansion'
          : 'insufficient-improvement-evidence',
      expansionAllowed: false,
    };
  const scopes: Array<[keyof AdmissionLimits, (w: WorkCandidate) => boolean]> = [
    ['company', (w) => w.companyId === candidate.companyId],
    ['project', (w) => w.projectId === candidate.projectId],
    ['agent', (w) => w.agentId === candidate.agentId],
    ['provider', (w) => w.provider === candidate.provider],
    ['repository', (w) => w.repository === candidate.repository],
  ];
  for (const [scope, matches] of scopes)
    if (active.filter(matches).length >= limits[scope])
      return {
        admitted: false,
        score: candidateScore,
        reason: `${scope}-wip-limit`,
        expansionAllowed: expansion,
      };
  const decision = Object.freeze({
    admitted: true,
    score: candidateScore,
    reason:
      candidate.class === 'repair' && reliability.errorBudgetBurn >= reliability.burnThreshold
        ? 'repair-prioritized-by-error-budget'
        : 'capacity-and-policy-available',
    expansionAllowed: expansion,
  });
  approvals.set(decision, JSON.stringify(candidate));
  return decision;
}

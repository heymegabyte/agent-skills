import { digest } from './control-plane-contracts.ts';

export type ExactCents = `${bigint}`;
export type BudgetHealth = 'PASS' | 'WARN' | 'BLOCKED' | 'UNVERIFIED';
export interface BudgetPolicy { scope: 'company' | 'project' | 'agent'; scopeId: string; limitCents: ExactCents; warnAtBps?: number; hardStop?: boolean }
export interface BudgetDecision { allowed: boolean; health: BudgetHealth; effectiveLimitCents: ExactCents; remainingCents: ExactCents; governingScope: string; reason: string }

const cents = (value: ExactCents) => BigInt(value);
const exact = (value: bigint): ExactCents => value.toString() as ExactCents;

export function evaluateBudget(policies: BudgetPolicy[], spentCents: ExactCents, requestedCents: ExactCents): BudgetDecision {
  if (!policies.length) return { allowed: false, health: 'UNVERIFIED', effectiveLimitCents: '0', remainingCents: '0', governingScope: 'none', reason: 'no applicable budget policy' };
  const governing = [...policies].sort((a, b) => cents(a.limitCents) < cents(b.limitCents) ? -1 : cents(a.limitCents) > cents(b.limitCents) ? 1 : 0)[0]!;
  const remaining = cents(governing.limitCents) - cents(spentCents);
  const projected = cents(spentCents) + cents(requestedCents);
  const warnAt = BigInt(governing.warnAtBps ?? 8000);
  const warning = projected * 10_000n >= cents(governing.limitCents) * warnAt;
  const exceeded = projected > cents(governing.limitCents);
  const allowed = !exceeded || governing.hardStop === false;
  return {
    allowed,
    health: exceeded && !allowed ? 'BLOCKED' : warning ? 'WARN' : 'PASS',
    effectiveLimitCents: governing.limitCents,
    remainingCents: exact(remaining > 0n ? remaining : 0n),
    governingScope: `${governing.scope}:${governing.scopeId}`,
    reason: exceeded ? (allowed ? 'soft limit exceeded' : 'hard limit exceeded') : warning ? 'warning threshold reached' : 'within budget',
  };
}

export interface Reservation { idempotencyKey: string; amountCents: ExactCents; settledCents: ExactCents; state: 'reserved' | 'settled' | 'released' }
export class ReservationLedger {
  readonly records = new Map<string, Reservation>();
  reserve(idempotencyKey: string, amountCents: ExactCents): Reservation {
    const existing = this.records.get(idempotencyKey);
    if (existing) {
      if (existing.amountCents !== amountCents) throw new Error('idempotency conflict');
      return existing;
    }
    const record: Reservation = { idempotencyKey, amountCents, settledCents: '0', state: 'reserved' };
    this.records.set(idempotencyKey, record);
    return record;
  }
  settle(key: string, actualCents: ExactCents): Reservation {
    const record = this.required(key);
    if (record.state === 'released') throw new Error('released reservation cannot settle');
    if (record.state === 'settled' && record.settledCents !== actualCents) throw new Error('settlement conflict');
    if (cents(actualCents) > cents(record.amountCents)) throw new Error('settlement exceeds reservation');
    Object.assign(record, { settledCents: actualCents, state: 'settled' as const });
    return record;
  }
  release(key: string): Reservation {
    const record = this.required(key);
    if (record.state === 'settled') return record;
    record.state = 'released';
    return record;
  }
  exposureCents(): ExactCents {
    return exact([...this.records.values()].reduce((sum, r) => sum + (r.state === 'reserved' ? cents(r.amountCents) : r.state === 'settled' ? cents(r.settledCents) : 0n), 0n));
  }
  private required(key: string): Reservation { const record = this.records.get(key); if (!record) throw new Error('unknown reservation'); return record; }
}

export function accountingHealth(input: { pendingCents: ExactCents; unpricedUnits: number; oldestPendingAgeMs: number; maxPendingAgeMs: number; blockOnUnpriced?: boolean }) {
  const stale = input.oldestPendingAgeMs > input.maxPendingAgeMs;
  const unpriced = input.unpricedUnits > 0;
  const blocked = stale || (unpriced && input.blockOnUnpriced !== false);
  return { status: blocked ? 'BLOCKED' as const : (unpriced || cents(input.pendingCents) > 0n) ? 'WARN' as const : 'PASS' as const, conservativeExposureCents: input.pendingCents, stale, unpriced };
}

export function planFleetBudgetSync(canonical: Array<{ name: string; budgetMonthlyCents: number }>, live: Record<string, { limitCents: ExactCents; explicit: boolean }>) {
  const changes = canonical.map((agent) => {
    const existing = live[agent.name];
    const proposed = String(agent.budgetMonthlyCents) as ExactCents;
    if (existing?.explicit) return { agent: agent.name, action: 'preserve' as const, current: existing.limitCents, proposed, reason: 'explicit live policy is authoritative' };
    return { agent: agent.name, action: existing?.limitCents === proposed ? 'noop' as const : 'propose' as const, current: existing?.limitCents ?? null, proposed, reason: 'canonical monthly fleet budget' };
  });
  return { schemaVersion: '1.0.0', changes, digest: digest(changes) };
}

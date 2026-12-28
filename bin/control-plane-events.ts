import { DatabaseSync } from 'node:sqlite';
import { digest } from './control-plane-contracts.ts';

export const EVENT_KINDS = ['assignment', 'comment', 'approval', 'dependency', 'deadline', 'failure', 'cancellation'] as const;
export type EventKind = typeof EVENT_KINDS[number];
export interface ControlEvent { idempotencyKey: string; correlationId: string; kind: EventKind; targetAgent: string; occurredAt: string; payloadRef?: string }
export interface WakeDecision { allowed: boolean; reason: string; wakeId?: string; eventKeys: string[] }

export class DurableEventInbox {
  readonly db: DatabaseSync;
  constructor(db: DatabaseSync) {
    this.db = db;
    db.exec(`CREATE TABLE IF NOT EXISTS control_events (
      idempotency_key TEXT PRIMARY KEY, correlation_id TEXT NOT NULL, kind TEXT NOT NULL,
      target_agent TEXT NOT NULL, occurred_at TEXT NOT NULL, payload_ref TEXT,
      state TEXT NOT NULL DEFAULT 'pending', lease_owner TEXT, lease_until TEXT, attempts INTEGER NOT NULL DEFAULT 0,
      acknowledged_at TEXT
    ); CREATE INDEX IF NOT EXISTS control_events_pending ON control_events(state, occurred_at);`);
  }
  ingest(event: ControlEvent): { inserted: boolean; event: ControlEvent } {
    if (!EVENT_KINDS.includes(event.kind) || !event.idempotencyKey || !event.correlationId || !event.targetAgent || !Number.isFinite(Date.parse(event.occurredAt))) throw new Error('invalid normalized event');
    const info = this.db.prepare(`INSERT OR IGNORE INTO control_events(idempotency_key,correlation_id,kind,target_agent,occurred_at,payload_ref) VALUES(?,?,?,?,?,?)`).run(event.idempotencyKey, event.correlationId, event.kind, event.targetAgent, event.occurredAt, event.payloadRef ?? null);
    return { inserted: info.changes === 1, event };
  }
  lease(owner: string, now: string, leaseMs: number, limit = 25): ControlEvent[] {
    const until = new Date(Date.parse(now) + leaseMs).toISOString();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const rows = this.db.prepare(`SELECT * FROM control_events WHERE (state='pending' OR (state='leased' AND lease_until < ?)) ORDER BY occurred_at, idempotency_key LIMIT ?`).all(now, limit) as any[];
      const update = this.db.prepare(`UPDATE control_events SET state='leased',lease_owner=?,lease_until=?,attempts=attempts+1 WHERE idempotency_key=?`);
      for (const row of rows) update.run(owner, until, row.idempotency_key);
      this.db.exec('COMMIT');
      return rows.map(rowToEvent);
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  acknowledge(keys: string[], owner: string): void {
    const statement = this.db.prepare(`UPDATE control_events SET state='acknowledged',acknowledged_at=?,lease_owner=NULL,lease_until=NULL WHERE idempotency_key=? AND lease_owner=?`);
    const now = new Date().toISOString();
    for (const key of keys) statement.run(now, key, owner);
  }
  replay(key: string): void { this.db.prepare(`UPDATE control_events SET state='pending',lease_owner=NULL,lease_until=NULL WHERE idempotency_key=? AND state!='acknowledged'`).run(key); }
  pendingCount(): number { return Number((this.db.prepare(`SELECT count(*) AS n FROM control_events WHERE state!='acknowledged'`).get() as any).n); }
}

function rowToEvent(row: any): ControlEvent { return { idempotencyKey: row.idempotency_key, correlationId: row.correlation_id, kind: row.kind, targetAgent: row.target_agent, occurredAt: row.occurred_at, ...(row.payload_ref ? { payloadRef: row.payload_ref } : {}) }; }

export function coalesceCompatible(events: ControlEvent[]): ControlEvent[][] {
  const groups = new Map<string, ControlEvent[]>();
  for (const event of events) {
    const key = `${event.correlationId}\0${event.targetAgent}\0${event.kind === 'comment' ? 'comment' : event.idempotencyKey}`;
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }
  return [...groups.values()];
}

export async function dispatchWake(events: ControlEvent[], gates: { authority: () => boolean; budget: () => boolean; circuit: () => boolean }, wake: (targetAgent: string, wakeId: string, events: ControlEvent[]) => Promise<void>): Promise<WakeDecision> {
  const keys = events.map((event) => event.idempotencyKey).sort();
  if (!events.length) return { allowed: false, reason: 'no compatible events', eventKeys: [] };
  for (const [name, gate] of Object.entries(gates)) if (!gate()) return { allowed: false, reason: `${name} gate denied`, eventKeys: keys };
  const wakeId = digest({ targetAgent: events[0]!.targetAgent, keys });
  await wake(events[0]!.targetAgent, wakeId, events);
  return { allowed: true, reason: 'wake delivered', wakeId, eventKeys: keys };
}

export function supervisoryHeartbeat(input: { pendingEvents: number; driftFindings: number; now: string; cadenceMs: number }) {
  const work = input.pendingEvents + input.driftFindings;
  return { launch: work > 0, reason: work > 0 ? 'pending control-plane work' : 'idle no-op suppressed', checkedAt: input.now, cadenceMs: input.cadenceMs, estimatedCostCents: work > 0 ? '1' : '0' };
}

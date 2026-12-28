import { digest, type ExecutionEnvelope } from './control-plane-contracts.ts';

export interface Route { id: string; authorized: boolean; healthy: boolean }
export interface RecoveryState { attempts: number; maxAttempts: number; deadlineAt: string; circuitOpen: boolean }
export function selectPaceRoute(routes: Route[], state: RecoveryState, now: string): { route?: Route; reason: string } {
  if (Date.parse(now) >= Date.parse(state.deadlineAt)) return { reason: 'deadline exceeded' };
  if (state.attempts >= state.maxAttempts) return { reason: 'retry budget exhausted' };
  if (state.circuitOpen) return { reason: 'circuit open' };
  const route = routes.find((candidate) => candidate.authorized && candidate.healthy);
  return route ? { route, reason: 'authorized healthy route' } : { reason: 'no authorized healthy route' };
}

export interface ChildExecution { id: string; state: 'running' | 'cancelled' | 'terminal'; checkpointRef?: string; reservationState: 'reserved' | 'released' | 'settled' }
export function propagateCancellation(parent: ExecutionEnvelope, children: ChildExecution[], checkpointRef: string): ChildExecution[] {
  if (!parent.executionId) throw new Error('parent identity required');
  return children.map((child) => child.state === 'running' ? { ...child, state: 'cancelled' as const, checkpointRef, reservationState: 'released' as const } : child);
}

export interface DeadLetter { identity: string; executionId: string; reason: string; replayKey: string; correctiveOriginKey: string }
export function deadLetter(executionId: string, reason: string): DeadLetter {
  const identity = digest({ executionId, reason });
  return { identity, executionId, reason, replayKey: `replay:${identity}`, correctiveOriginKey: `dead-letter:${identity}` };
}

export const RECOVERY_EXERCISES = [
  { id: 'database-restore', objective: 'restore evidence within 30 minutes without production mutation' },
  { id: 'gateway-loss', objective: 'select authorized PACE route within 60 seconds' },
  { id: 'provider-outage', objective: 'open circuit and stop retries within configured budget' },
  { id: 'runner-loss', objective: 'cancel children and release reservations within grace period' },
  { id: 'credential-unavailability', objective: 'remain BLOCKED without secret bypass' },
] as const;

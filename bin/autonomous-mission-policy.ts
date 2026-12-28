export type AutonomyDecision = 'execute' | 'expand' | 'reject-expansion' | 'stop-budget' | 'escalate-ceo';
export interface AutonomyInput {
  committedOutcomeComplete: boolean; reversible: boolean; inScope: boolean; adjacent: boolean;
  evidenceStrength: number; measurableValue: number; verifiable: boolean; budgetHealthy: boolean;
  deadlineHealthy: boolean; displacesCommittedWork: boolean;
  protectedEffect?: 'destructive-data' | 'credential' | 'billing' | 'legal' | 'mass-communication' | 'unrelated-infrastructure' | 'material-security-availability';
}
export function decideAutonomy(input: AutonomyInput): { decision: AutonomyDecision; reason: string; route: 'self' | 'ceo' } {
  if (input.protectedEffect || !input.reversible || !input.inScope) return { decision: 'escalate-ceo', reason: input.protectedEffect ?? 'new or irreversible authority', route: 'ceo' };
  if (!input.budgetHealthy || !input.deadlineHealthy || input.displacesCommittedWork) return { decision: 'stop-budget', reason: 'budget, deadline, or committed outcome would be threatened', route: 'self' };
  if (!input.committedOutcomeComplete) return { decision: 'execute', reason: 'finish committed outcome first', route: 'self' };
  if (input.adjacent && input.evidenceStrength >= 0.8 && input.measurableValue > 0 && input.verifiable) return { decision: 'expand', reason: 'bounded evidence-backed adjacent improvement', route: 'self' };
  return { decision: 'reject-expansion', reason: 'speculative, repetitive, or unverifiable expansion', route: 'self' };
}

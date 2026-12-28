import { digest, type EvaluationRecord, type ReadinessStatus } from './control-plane-contracts.ts';

export interface OutcomeScorecard {
  key: string; samples: number; acceptanceRate: number; escapedDefects: number; rollbackRate: number;
  humanReworkMinutes: number; averageCycleTimeMs: number; costCentsExact: string; safetyFindings: number;
  recoverySuccessRate: number | null; evidenceDigest: string;
}

function versionKey(record: EvaluationRecord): string {
  return [record.taskClass, record.agentVersion, record.skillVersion, record.promptPolicyVersion, record.model, record.provider, record.environment, record.evaluatorVersion].join('|');
}

export function buildScorecards(records: EvaluationRecord[]): OutcomeScorecard[] {
  const groups = new Map<string, EvaluationRecord[]>();
  for (const record of records) groups.set(versionKey(record), [...(groups.get(versionKey(record)) ?? []), record]);
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, rows]) => {
    const recoveries = rows.filter((r) => r.recoverySucceeded !== undefined);
    const unsigned = {
      key, samples: rows.length,
      acceptanceRate: rows.filter((r) => r.accepted).length / rows.length,
      escapedDefects: rows.reduce((n, r) => n + r.escapedDefects, 0),
      rollbackRate: rows.reduce((n, r) => n + r.rollbacks, 0) / rows.length,
      humanReworkMinutes: rows.reduce((n, r) => n + r.humanReworkMinutes, 0),
      averageCycleTimeMs: rows.reduce((n, r) => n + r.cycleTimeMs, 0) / rows.length,
      costCentsExact: rows.reduce((n, r) => n + BigInt(r.costCentsExact), 0n).toString(),
      safetyFindings: rows.reduce((n, r) => n + r.safetyFindings, 0),
      recoverySuccessRate: recoveries.length ? recoveries.filter((r) => r.recoverySucceeded).length / recoveries.length : null,
    };
    return { ...unsigned, evidenceDigest: digest(rows.map((r) => r.evaluationId).sort()) };
  });
}

export interface PromotionPolicy { minimumSamples: number; minimumAcceptanceRate: number; maximumRollbackRate: number; maximumSafetyFindings: number }
export function evaluatePromotion(candidate: OutcomeScorecard, baseline: OutcomeScorecard | undefined, policy: PromotionPolicy) {
  if (candidate.samples < policy.minimumSamples) return { status: 'experimental' as const, reason: 'insufficient samples' };
  if (candidate.acceptanceRate < policy.minimumAcceptanceRate || candidate.rollbackRate > policy.maximumRollbackRate || candidate.safetyFindings > policy.maximumSafetyFindings) return { status: 'rejected' as const, reason: 'absolute regression threshold failed' };
  if (baseline && (candidate.acceptanceRate < baseline.acceptanceRate || candidate.rollbackRate > baseline.rollbackRate || candidate.escapedDefects > baseline.escapedDefects)) return { status: 'rejected' as const, reason: 'candidate regresses baseline' };
  return { status: 'promotable' as const, reason: 'evidence thresholds satisfied' };
}

export function correctiveWork(input: { kind: 'regression' | 'recovery-objective'; subject: string; evidenceDigest: string; severity: 'medium' | 'high' | 'critical' }) {
  const originKey = `evaluation:${digest({ kind: input.kind, subject: input.subject })}`;
  return { originKey, title: `${input.kind}: ${input.subject}`, evidenceDigest: input.evidenceDigest, severity: input.severity, acceptanceCriteria: 'scorecard and recovery objectives return within policy' };
}

export function baselineArtifact(input: { records: EvaluationRecord[]; liveDoctorStatus?: ReadinessStatus }, generatedAt: string) {
  const scorecards = buildScorecards(input.records);
  const liveStatus = input.liveDoctorStatus ?? 'UNVERIFIED';
  const unsigned = { schemaVersion: '1.0.0', generatedAt, status: liveStatus, scorecards, liveEvidence: liveStatus === 'UNVERIFIED' ? 'live control-plane state not proven' : 'doctor evidence attached' };
  return { ...unsigned, integrityDigest: digest(unsigned) };
}

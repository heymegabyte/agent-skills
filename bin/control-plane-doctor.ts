import { execFileSync } from 'node:child_process';
import { isRecordedInstant } from './validate-schema-instance.ts';
import { READINESS_STATUSES, digest } from './control-plane-contracts.ts';
import { analyticsDoctor } from './operational-analytics.ts';

export type DoctorStatus = 'PASS' | 'FAIL' | 'SKIP' | 'BLOCKED' | 'UNVERIFIED';
export interface ProbeResult { id: string; status: DoctorStatus; observedAt: string; summary: string; evidenceRef?: string; findingKey?: string }
export type Probe = () => Promise<ProbeResult> | ProbeResult;

export async function runEstateDoctor(probes: Record<string, Probe>, now: string, freshnessMs = 900_000) {
  if (typeof now !== 'string' || !isRecordedInstant(now) || !Number.isFinite(freshnessMs) || freshnessMs < 0) {
    throw new Error('Invalid doctor clock or freshness window');
  }
  const rank: Record<DoctorStatus, number> = { SKIP: 0, PASS: 1, UNVERIFIED: 2, BLOCKED: 3, FAIL: 4 };
  const findings = new Map<string, ProbeResult>();
  for (const [id, probe] of Object.entries(probes).sort(([a], [b]) => a.localeCompare(b))) {
    let result: ProbeResult;
    try {
      const raw = await probe();
      const validTime = typeof raw.observedAt === 'string' && isRecordedInstant(raw.observedAt);
      const age = validTime ? Date.parse(now) - Date.parse(raw.observedAt) : NaN;
      const adverse = raw.status === 'FAIL' || raw.status === 'BLOCKED';
      const validSummary = typeof raw.summary === 'string' && raw.summary.trim();
      const valid = READINESS_STATUSES.includes(raw.status) && validSummary && age >= 0 && age <= freshnessMs;
      result = {
        id, status: adverse || valid ? raw.status : 'UNVERIFIED',
        observedAt: validTime ? raw.observedAt : now,
        summary: validSummary && (adverse || valid) ? raw.summary : 'Invalid or stale probe evidence',
        ...(typeof raw.findingKey === 'string' && raw.findingKey.trim() ? { findingKey: raw.findingKey } : {}),
        ...(typeof raw.evidenceRef === 'string' && raw.evidenceRef.trim() ? { evidenceRef: raw.evidenceRef } : {}),
      };
    } catch {
      result = { id, status: 'UNVERIFIED', observedAt: now, summary: 'Probe unavailable' };
    }
    const key = result.findingKey ?? id;
    const prior = findings.get(key);
    if (!prior || rank[result.status] > rank[prior.status] ||
        (result.status === prior.status && !prior.evidenceRef && result.evidenceRef)) findings.set(key, result);
  }
  const normalized = [...findings.values()];
  const status = normalized.reduce<DoctorStatus>((worst, result) =>
    rank[result.status] > rank[worst] ? result.status : worst, normalized.length ? 'SKIP' : 'UNVERIFIED');
  const unsigned = { schemaVersion: '1.0.0', generatedAt: now, status, results: normalized };
  return { ...unsigned, integrityDigest: digest(unsigned), correctiveIssuePlan: normalized.filter((r) => ['FAIL', 'BLOCKED'].includes(r.status)).map((r) => ({ originKey: `estate-doctor:${r.findingKey ?? r.id}`, title: r.summary, action: 'plan-only' })) };
}

export function commandProbe(id: string, command: string, args: string[], now: string): Probe {
  return () => {
    try {
      execFileSync(command, args, { encoding: 'utf8', timeout: 30_000, stdio: ['ignore', 'pipe', 'pipe'] });
      return { id, status: 'PASS', observedAt: now, summary: `${id} completed read-only` };
    } catch (error) { return { id, status: 'FAIL', observedAt: now, summary: `${id} failed`, evidenceRef: error instanceof Error ? error.name : 'command-error' }; }
  };
}

export function boundedDriftProbe(now: string, options: { sourceRoot?: string; sourceRevision?: string; installedRoot?: string } = {}): Probe {
  return () => {
    const sourceRoot = options.sourceRoot ?? process.cwd();
    const sourceRevision = options.sourceRevision ?? execFileSync('git', ['rev-parse', 'HEAD'], { cwd: sourceRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const args = ['--experimental-strip-types', 'bin/bounded-drift-detector.ts', '--source-root', sourceRoot, '--source-revision', sourceRevision, '--json'];
    if (options.installedRoot) args.push('--installed-root', options.installedRoot);
    try {
      const report = JSON.parse(execFileSync('node', args, { cwd: sourceRoot, encoding: 'utf8', timeout: 30_000, stdio: ['ignore', 'pipe', 'pipe'] })) as { status: 'PASS' | 'DRIFT' | 'UNVERIFIED'; findings: Array<{ status: string }> };
      return { id: 'bounded-instruction-drift', status: report.status === 'DRIFT' ? 'FAIL' : report.status, observedAt: now, summary: `bounded drift ${report.status}; findings=${report.findings.length}`, evidenceRef: `drift:${report.status.toLowerCase()}` };
    } catch (error) {
      return { id: 'bounded-instruction-drift', status: 'FAIL', observedAt: now, summary: 'bounded drift detector failed', evidenceRef: error instanceof Error ? error.name : 'command-error' };
    }
  };
}

export function fixtureProbes(now: string): Record<string, Probe> {
  return Object.fromEntries(['paperclip-api-version-accounting-budgets', 'openclaw-health-config', 'approved-secret-presence', 'runner-health', 'backup-evidence', 'synchronization-drift', 'event-dispatch', 'recovery-controls', 'provenance'].map((id) => [id, () => ({ id, status: 'PASS', observedAt: now, summary: `${id} fixture healthy` })]));
}

function portfolioProbe(now: string, sourceRoot: string): Probe {
  return () => {
    const result = (status: DoctorStatus, summary: string): ProbeResult =>
      ({ id: 'portfolio-health', observedAt: now, status, summary });
    const unknown = result('UNVERIFIED', 'Incomplete local gateway or runner evidence');
    const started = Date.now();
    let output: string;
    try {
      output = execFileSync('python3', ['control-plane/portfolio-health.py', '--json', '--local-only'], {
        cwd: sourceRoot, encoding: 'utf8', timeout: 30_000, stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch {
      return result('FAIL', 'Local portfolio report command failed');
    }
    try {
      const report: unknown = JSON.parse(output);
      if (!report || typeof report !== 'object' || !('schema' in report) || report.schema !== 1
        || !('derived' in report) || report.derived !== true || !('observedAt' in report)
        || typeof report.observedAt !== 'string' || !isRecordedInstant(report.observedAt)
        || Date.parse(report.observedAt) < started || Date.parse(report.observedAt) > Date.now()) return unknown;
      const gateway = 'gateway' in report ? report.gateway : undefined;
      if (gateway === 'unhealthy') return result('FAIL', 'Local gateway reported unhealthy');
      if (!('runners' in report) || !Array.isArray(report.runners) || !report.runners.length) return unknown;
      const services = new Set<string>();
      let complete = gateway === 'healthy';
      for (const row of report.runners as unknown[]) {
        if (!row || typeof row !== 'object' || !('service' in row) || typeof row.service !== 'string'
          || !/^agent-runner-(?:0[1-9]|1[0-9]|20)\.service$/.test(row.service) || !('state' in row)) {
          complete = false;
          continue;
        }
        if (row.state === 'failed' || row.state === 'inactive') return result('FAIL', 'Local runner unavailable');
        if (row.state !== 'active' || services.has(row.service)) complete = false;
        services.add(row.service);
      }
      return complete ? result('PASS', 'Local gateway healthy and reported runners active') : unknown;
    } catch {
      return unknown;
    }
  };
}

export function existingDoctorProbes(now: string, portfolioRoot = process.cwd()): Record<string, Probe> {
  return {
    'skills-doctor': commandProbe('skills-doctor', 'python3', ['control-plane/skills-doctor.py', '--json'], now),
    'plugin-doctor': commandProbe('plugin-doctor', 'node', ['bin/doctor.mjs', '--json'], now),
    'portfolio-health': portfolioProbe(now, portfolioRoot),
    'bounded-instruction-drift': boundedDriftProbe(now, { sourceRevision: process.env.AGENT_SKILLS_TRUTH_REVISION }),
  };
}

export function analyticsDoctorProbes(now: string, env: NodeJS.ProcessEnv = process.env): Record<string, Probe> {
  const report = analyticsDoctor(env);
  return Object.fromEntries(report.checks.map((check) => {
    const id = String(check.id);
    return [id, () => ({
      id,
      status: check.status as DoctorStatus,
      observedAt: now,
      summary: `${id} ${check.status}; retention=${check.retentionDays}d sample=${check.sampleRate} privacy=${check.privacy}`,
    })];
  }));
}

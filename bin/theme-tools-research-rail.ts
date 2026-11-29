#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { executeResearch, type ResearchRail, type ResearchRequest as DeliberationResearchRequest, type ResearchReceipt } from './evidence-gated-deliberation.ts';
import type { HydratedPrompt, ResearchRoutingDecision } from './prompt-hydrator.ts';

export interface ThemeToolsResearchAuthority {
  tenantId: string; actorId: string; environmentId: string; serviceId: string;
  authorizationGeneration: number; grants: string[];
}

export interface BrokerProcessResult { exitCode: number; stdout: string; stderr: string; }
export interface BrokerProcessRunner { run(executable: string, args: string[], input: string, signal?: AbortSignal): Promise<BrokerProcessResult>; }

export interface RoutableEvidenceArtifact {
  schemaVersion: '1.0.0'; artifactId: string; tenantId: string; environmentId: string;
  generatedAt: string; expiresAt: string;
  readiness: 'declared' | 'locally_tested' | 'sandbox_verified' | 'production_observed';
  evidence: Array<{ id: string; skillIds: string[]; routingTags: string[]; sourceVersion: string; researchDate: string; citationIds: string[]; confidence: number; contradictionIds: string[] }>;
  contradictions: Array<{ id: string; summary: string }>;
  unresolvedQuestions: string[];
  budgetStatus: 'within_budget' | 'partial' | 'exhausted' | 'cancelled';
  integrityDigest: string;
}

interface BrokerProjection {
  artifact: RoutableEvidenceArtifact;
  findings: Array<{ sourceId: string; url: string; title: string; observedAt: string; excerpt: string; sourceType: 'primary' | 'competitor' | 'substitute'; contentDigest: string }>;
}

interface BrokerEnvelope {
  schemaVersion: '1.0.0'; ok: true; command: 'run';
  result: { run: { runId: string; status: string }; routableEvidence: BrokerProjection; report: { status: 'partial' | 'completed' } };
}

const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/;

export const defaultBrokerProcessRunner: BrokerProcessRunner = {
  run(executable, args, input, signal) {
    return new Promise((resolveRun, reject) => {
      const child = spawn(executable, args, { stdio: ['pipe', 'pipe', 'pipe'], signal });
      const stdout: Buffer[] = []; const stderr: Buffer[] = [];
      let outputBytes = 0;
      const collect = (target: Buffer[], chunk: Buffer) => {
        outputBytes += chunk.length;
        if (outputBytes > 10_000_000) { child.kill('SIGTERM'); reject(new Error('Research broker output exceeded its bound')); return; }
        target.push(chunk);
      };
      child.stdout.on('data', (chunk: Buffer) => collect(stdout, chunk));
      child.stderr.on('data', (chunk: Buffer) => collect(stderr, chunk));
      child.once('error', reject);
      child.once('close', (code) => resolveRun({ exitCode: code ?? 1, stdout: Buffer.concat(stdout).toString('utf8'), stderr: Buffer.concat(stderr).toString('utf8') }));
      child.stdin.end(input);
    });
  },
};

function validateProjection(projection: BrokerProjection, authority: ThemeToolsResearchAuthority, now: number): void {
  const artifact = projection.artifact;
  if (artifact.schemaVersion !== '1.0.0' || artifact.tenantId !== authority.tenantId || artifact.environmentId !== authority.environmentId) throw new Error('Research artifact scope mismatch');
  const expiresAt = Date.parse(artifact.expiresAt);
  const generatedAt = Date.parse(artifact.generatedAt);
  if (!IDENTIFIER.test(artifact.artifactId) || !/^[a-f0-9]{64}$/.test(artifact.integrityDigest)
    || !Number.isFinite(expiresAt) || !Number.isFinite(generatedAt)
    || expiresAt <= now || expiresAt <= generatedAt || generatedAt > now + 300_000) {
    throw new Error('Research artifact integrity or retention is invalid');
  }
  if (!artifact.evidence.length || artifact.evidence.some((item) => !IDENTIFIER.test(item.id) || !item.citationIds.length || !item.sourceVersion || Number.isNaN(Date.parse(item.researchDate)) || item.confidence < 0 || item.confidence > 1)) throw new Error('Research artifact evidence is invalid');
  for (const finding of projection.findings) {
    const url = new URL(finding.url);
    if (url.protocol !== 'https:' || url.username || url.password || !finding.title.trim() || !finding.excerpt.trim() || !Number.isFinite(Date.parse(finding.observedAt)) || !/^[a-f0-9]{64}$/.test(finding.contentDigest)) throw new Error('Research finding is invalid');
  }
}

export class ThemeToolsResearchRail {
  public readonly railName = 'approved:theme-tools';
  private readonly projections: BrokerProjection[] = [];
  private readonly config: {
    decision: ResearchRoutingDecision;
    authority: ThemeToolsResearchAuthority;
    brokerExecutable?: string;
    runner?: BrokerProcessRunner;
    now?: () => number;
  };
  public constructor(config: ThemeToolsResearchRail['config']) { this.config = config; }

  public readonly execute: ResearchRail = async (request) => {
    if (this.config.decision.mode === 'none') throw new Error('Theme.tools research rail cannot run for a none decision');
    const now = this.config.now?.() ?? Date.now();
    const maximumSources = Math.min(request.budget, this.config.decision.maximumSources);
    const requestDigest = digest(`${this.config.authority.tenantId}:${this.config.authority.environmentId}:${request.domain}:${request.query}`);
    const command = {
      schemaVersion: '1.0.0', command: 'run', deadlineMs: now + this.config.decision.maximumElapsedMs,
      pollIntervalMs: 1_000,
      request: {
        schemaVersion: '1.0.0', requestId: `request:${requestDigest.slice(0, 24)}`, idempotencyKey: `research:${requestDigest}`,
        question: request.query, authority: this.config.authority, requestedAt: new Date(now).toISOString(),
        budget: { maximumElapsedMs: this.config.decision.maximumElapsedMs, maximumSearches: maximumSources, maximumFetchedPages: maximumSources * 4, maximumRenderedPages: Math.min(4, maximumSources), maximumModelTokens: maximumSources * 4_000, maximumEstimatedCostMicrounits: maximumSources * 10_000, maximumIterations: 4 },
        requiredSourceKinds: request.domain === 'primary-sources' ? ['primary', 'official'] : ['independent'],
      },
    };
    const runner = this.config.runner ?? defaultBrokerProcessRunner;
    const signal = AbortSignal.timeout(this.config.decision.maximumElapsedMs);
    const result = await runner.run(this.config.brokerExecutable ?? 'theme-research', [], JSON.stringify(command), signal);
    if (result.exitCode !== 0) throw new Error('Theme.tools research broker failed');
    let envelope: BrokerEnvelope;
    try { envelope = JSON.parse(result.stdout) as BrokerEnvelope; } catch { throw new Error('Theme.tools research broker returned invalid JSON'); }
    if (envelope.schemaVersion !== '1.0.0' || envelope.ok !== true || envelope.command !== 'run' || !['partial', 'completed'].includes(envelope.result.report.status)) throw new Error('Theme.tools research broker returned an invalid envelope');
    validateProjection(envelope.result.routableEvidence, this.config.authority, now);
    this.projections.push(envelope.result.routableEvidence);
    return {
      rail: this.railName,
      findings: envelope.result.routableEvidence.findings.map((finding) => ({ url: finding.url, title: finding.title, observedAt: finding.observedAt, excerpt: finding.excerpt, sourceType: finding.sourceType })),
      conflicts: envelope.result.routableEvidence.artifact.contradictions.map((item) => item.summary),
      cacheHit: false,
    };
  };

  public async routePostResearch(prompt: string, checkout: string): Promise<unknown[]> {
    const runner = this.config.runner ?? defaultBrokerProcessRunner;
    const routed: unknown[] = [];
    for (const projection of this.projections) {
      const directory = await mkdtemp(join(tmpdir(), 'theme-tools-research-'));
      const artifactPath = join(directory, 'evidence.json');
      try {
        await writeFile(artifactPath, `${JSON.stringify(projection.artifact)}\n`, { mode: 0o600 });
        const result = await runner.run('python3', [resolve(checkout, 'bin/skill-router.py'), 'route', '--prompt-stdin', '--cwd', checkout, '--pass', 'post-research', '--evidence', artifactPath, '--tenant', this.config.authority.tenantId, '--environment', this.config.authority.environmentId, '--offline'], prompt);
        if (result.exitCode !== 0) throw new Error('Post-research skill routing failed');
        routed.push(JSON.parse(result.stdout));
      } finally {
        await rm(directory, { recursive: true, force: true });
      }
    }
    return routed;
  }
}

export async function executeHydratedThemeToolsResearch(input: {
  hydrated: HydratedPrompt;
  requests: DeliberationResearchRequest[];
  authority: ThemeToolsResearchAuthority;
  runner?: BrokerProcessRunner;
  brokerExecutable?: string;
}): Promise<{ rail: ThemeToolsResearchRail | null; receipts: ResearchReceipt[]; postResearchRoutes: unknown[] }> {
  if (input.hydrated.researchDecision.mode === 'none') return { rail: null, receipts: [], postResearchRoutes: [] };
  const rail = new ThemeToolsResearchRail({ decision: input.hydrated.researchDecision, authority: input.authority, ...(input.runner ? { runner: input.runner } : {}), ...(input.brokerExecutable ? { brokerExecutable: input.brokerExecutable } : {}) });
  const receipts = await executeResearch(input.requests, rail.execute, Date.now(), 30 * 86_400_000, new Set([rail.railName]));
  const postResearchRoutes = await rail.routePostResearch(input.hydrated.originalRequest, input.hydrated.checkout);
  return { rail, receipts, postResearchRoutes };
}

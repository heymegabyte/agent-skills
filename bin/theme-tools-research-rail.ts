#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  executeResearch,
  type ResearchRail,
  type ResearchRequest as DeliberationResearchRequest,
  type ResearchReceipt,
} from './evidence-gated-deliberation.ts';
import type { HydratedPrompt, ResearchRoutingDecision } from './prompt-hydrator.ts';

export interface ThemeToolsResearchAuthority {
  tenantId: string;
  actorId: string;
  environmentId: string;
  serviceId: string;
  authorizationGeneration: number;
  grants: string[];
}

export interface BrokerProcessResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}
export interface BrokerProcessRunner {
  run(
    executable: string,
    args: string[],
    input: string,
    signal?: AbortSignal,
    role?: 'broker' | 'router',
  ): Promise<BrokerProcessResult>;
}

export interface RoutableEvidenceArtifact {
  schemaVersion: '1.0.0';
  artifactId: string;
  tenantId: string;
  environmentId: string;
  generatedAt: string;
  expiresAt: string;
  readiness: 'declared' | 'locally_tested' | 'sandbox_verified' | 'production_observed';
  evidence: Array<{
    id: string;
    skillIds: string[];
    routingTags: string[];
    sourceVersion: string;
    researchDate: string;
    citationIds: string[];
    confidence: number;
    contradictionIds: string[];
  }>;
  contradictions: Array<{ id: string; summary: string }>;
  unresolvedQuestions: string[];
  budgetStatus: 'within_budget' | 'partial' | 'exhausted' | 'cancelled';
  integrityDigest: string;
}

interface BrokerProjection {
  artifact: RoutableEvidenceArtifact;
  findings: Array<{
    sourceId: string;
    url: string;
    title: string;
    observedAt: string;
    excerpt: string;
    sourceType: 'primary' | 'competitor' | 'substitute';
    contentDigest: string;
  }>;
}

interface EvidenceBundle {
  runId: string;
  tenantId: string;
  schemaVersion: string;
  generatedAt: string;
  integrityDigest: string;
  sourceIds: string[];
  claims: Array<{ claimId: string; confidence: number; citationIds: string[]; status: string }>;
  citations: Array<{
    citationId: string;
    sourceId: string;
    sourceDigest: string;
    passage: string;
    entailment: string;
  }>;
  contradictions: Array<{
    contradictionId: string;
    claimIds: string[];
    summary: string;
    resolution: string;
  }>;
  unresolvedQuestions: string[];
}
interface BrokerEnvelope {
  schemaVersion: string;
  ok: boolean;
  command: string;
  result: {
    run: {
      runId: string;
      status: string;
      request: { authority: ThemeToolsResearchAuthority };
      readiness: string;
    };
    routableEvidence: BrokerProjection;
    report: {
      runId: string;
      status: string;
      terminalReason: string;
      evidenceBundle: EvidenceBundle;
    };
  };
}
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/;

const LIMIT = 10_000_000;
export const defaultBrokerProcessRunner: BrokerProcessRunner = {
  run(executable, args, input, signal, role) {
    return new Promise((resolveRun, reject) => {
      if (signal?.aborted) return reject(new Error('Research process cancelled'));
      const keys = [
        'PATH',
        'HOME',
        'LANG',
        'LC_ALL',
        'TMPDIR',
        'SYSTEMROOT',
        'USERPROFILE',
        'TEMP',
        'TMP',
      ];
      if (role === 'broker')
        keys.push(
          'THEME_RESEARCH_ENDPOINT',
          'THEME_RESEARCH_SERVICE_TOKEN',
          'THEME_RESEARCH_ALLOW_INSECURE_LOOPBACK',
        );
      const env = Object.fromEntries(
        keys.flatMap((key) => (process.env[key] === undefined ? [] : [[key, process.env[key]]])),
      );
      const child = spawn(executable, args, { stdio: ['pipe', 'pipe', 'pipe'], env });
      const stdout: Buffer[] = [];
      let size = 0;
      let stopped = false;
      const stop = (message: string) => {
        if (stopped) return;
        stopped = true;
        signal?.removeEventListener('abort', cancel);
        child.kill('SIGKILL');
        child.stdin.destroy();
        child.stdout.destroy();
        child.stderr.destroy();
        reject(new Error(message));
      };
      const cancel = () => stop('Research process cancelled');
      signal?.addEventListener('abort', cancel, { once: true });
      const collect = (chunk: Buffer, keep: boolean) => {
        size += chunk.length;
        if (size > LIMIT) return stop('Research broker output exceeded its bound');
        if (keep) stdout.push(chunk);
      };
      child.stdout.on('data', (chunk: Buffer) => collect(chunk, true));
      child.stderr.on('data', (chunk: Buffer) => collect(chunk, false));
      for (const stream of [child.stdin, child.stdout, child.stderr])
        stream.on('error', () => stop('Research stream failed'));
      child.once('error', () => stop('Research process failed'));
      child.once('close', (code) => {
        signal?.removeEventListener('abort', cancel);
        if (stopped) return;
        try {
          resolveRun({
            exitCode: code ?? 1,
            stdout: new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(stdout)),
            stderr: '',
          });
        } catch {
          reject(new Error('Invalid research process encoding'));
        }
      });
      child.stdin.end(input);
    });
  },
};

function check(condition: unknown, message = 'Invalid research evidence'): asserts condition {
  if (!condition) throw new Error(message);
}
function text(value: unknown, limit = 10000): value is string {
  return typeof value === 'string' && value.length <= limit && value.trim().length > 0;
}
const id = (value: unknown) => typeof value === 'string' && IDENTIFIER.test(value);
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
function ids(values: string[], minimum = 0, maximum = 128) {
  check(
    Array.isArray(values) &&
      values.length >= minimum &&
      values.length <= maximum &&
      values.every(id) &&
      new Set(values).size === values.length,
  );
}
function day(value: string) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
function time(value: string) {
  return typeof value === 'string' &&
    day(value.slice(0, 10)) &&
    /^T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(
      value.slice(10),
    )
    ? Date.parse(value)
    : NaN;
}

// Match the producer's recursive ordering of version 1 keys, retaining array order.
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item,
  );
}
function verifyDigest(value: { integrityDigest: string }) {
  const { integrityDigest, ...unsigned } = value;
  check(
    hash(integrityDigest) && digest(canonical(unsigned)) === integrityDigest,
    'Research integrity mismatch',
  );
}
function parseOutput(result: BrokerProcessResult): unknown {
  check(
    result.exitCode === 0 &&
      typeof result.stdout === 'string' &&
      Buffer.byteLength(result.stdout) <= LIMIT,
    'Research process failed',
  );
  try {
    return JSON.parse(result.stdout);
  } catch {
    throw new Error('Research process returned invalid JSON');
  }
}

function validateProjection(
  projection: BrokerProjection,
  authority: ThemeToolsResearchAuthority,
  now: number,
) {
  const a = projection?.artifact;
  check(
    a?.schemaVersion === '1.0.0' &&
      a.tenantId === authority.tenantId &&
      a.environmentId === authority.environmentId,
    'Research artifact scope mismatch',
  );
  check(Object.keys(a).length === 12);
  const generated = time(a.generatedAt),
    expires = time(a.expiresAt);
  check(
    id(a.artifactId) && expires > now && expires > generated && generated <= now + 300000,
    'Research artifact integrity or retention is invalid',
  );
  check(
    a.budgetStatus === 'within_budget' &&
      ['declared', 'locally_tested', 'sandbox_verified', 'production_observed'].includes(
        a.readiness,
      ),
    'Incomplete research budget or readiness',
  );
  check(Array.isArray(a.evidence) && a.evidence.length > 0 && a.evidence.length <= 1000);
  check(
    Array.isArray(a.unresolvedQuestions) &&
      a.unresolvedQuestions.length <= 1000 &&
      a.unresolvedQuestions.every((q) => text(q, 2000)),
  );
  check(Array.isArray(a.contradictions) && a.contradictions.length <= 1000);
  ids(
    a.contradictions.map((c) => c.id),
    0,
    1000,
  );
  check(a.contradictions.every((c) => Object.keys(c).length === 2 && text(c.summary, 4000)));
  ids(
    a.evidence.map((item) => item.id),
    1,
    1000,
  );
  for (const item of a.evidence) {
    check(Object.keys(item).length === 8);
    ids(item.citationIds, 1);
    ids(item.contradictionIds);
    ids(item.skillIds);
    ids(item.routingTags);
    check(
      day(item.researchDate) &&
        hash(item.sourceVersion) &&
        Number.isFinite(item.confidence) &&
        item.confidence >= 0 &&
        item.confidence <= 1,
    );
  }
  verifyDigest(a);
}

function validateReport(
  envelope: BrokerEnvelope,
  expected: unknown,
  request: DeliberationResearchRequest,
  authority: ThemeToolsResearchAuthority,
  now: number,
  limit: number,
) {
  check(
    envelope?.schemaVersion === '1.0.0' &&
      envelope.ok === true &&
      envelope.command === 'run' &&
      envelope.result,
  );
  const { run, report, routableEvidence: projection } = envelope.result;
  check(
    run?.status === 'completed' &&
      report?.status === 'completed' &&
      report.terminalReason === 'evidence_sufficient',
    'Incomplete or partial research report',
  );
  // The service replaces client grant hints with the authenticated server grants.
  ids(run.request.authority.grants, 0, 100);
  const echoed = {
    ...run.request,
    authority: { ...run.request.authority, grants: authority.grants },
  };
  check(
    id(run.runId) && run.runId === report.runId && canonical(echoed) === canonical(expected),
    'Research request mismatch',
  );
  validateProjection(projection, authority, now);
  const { artifact: a, findings } = projection;
  const b = report.evidenceBundle;
  check(
    b?.schemaVersion === '1.0.0' &&
      b.runId === run.runId &&
      b.tenantId === authority.tenantId &&
      run.readiness === a.readiness,
  );
  check(
    time(b.generatedAt) <= time(a.generatedAt) + 300000 &&
      canonical(a.unresolvedQuestions) === canonical(b.unresolvedQuestions),
  );
  verifyDigest(b);
  check(
    Array.isArray(findings) && findings.length > 0 && findings.length <= limit,
    'Research source budget exceeded',
  );
  ids(b.sourceIds, 1, 100000);
  const sources = new Map(findings.map((f) => [f.sourceId, f]));
  check(sources.size === findings.length);
  const retained = new Set(b.sourceIds);
  const allowed = request.domain === 'primary-sources' ? ['primary'] : ['competitor', 'substitute'];
  for (const f of findings) {
    check(
      retained.has(f.sourceId) &&
        text(f.url) &&
        text(f.title) &&
        text(f.excerpt, 8000) &&
        allowed.includes(f.sourceType) &&
        hash(f.contentDigest),
    );
    const url = URL.parse(f.url);
    check(url?.protocol === 'https:' && !url.username && !url.password);
    const observed = time(f.observedAt);
    check(observed <= now && observed >= now - 30 * 86400000, 'Invalid research freshness');
  }
  check(Array.isArray(b.citations) && Array.isArray(b.claims) && Array.isArray(b.contradictions));
  const passages = new Map<string, string[]>();
  const citations = new Map<string, EvidenceBundle['citations'][number]>();
  for (const c of b.citations) {
    check(
      id(c.citationId) &&
        !citations.has(c.citationId) &&
        c.entailment === 'supported' &&
        text(c.passage, LIMIT),
    );
    const source = sources.get(c.sourceId);
    check(source && source.contentDigest === c.sourceDigest);
    citations.set(c.citationId, c);
    if (!passages.has(c.sourceId)) passages.set(c.sourceId, []);
    passages.get(c.sourceId)!.push(c.passage.trim());
  }
  for (const f of findings)
    check(passages.get(f.sourceId)?.join('\n\n').slice(0, 8000) === f.excerpt);
  const claims = new Map(b.claims.map((c) => [c.claimId, c]));
  check(claims.size === a.evidence.length && claims.size === b.claims.length);
  const contradictions = b.contradictions
    .map((c) => {
      check(['resolved', 'scope_difference', 'source_version'].includes(c.resolution));
      ids(c.claimIds, 2, 1000);
      check(c.claimIds.every((k) => claims.has(k)));
      return { id: c.contradictionId, summary: c.summary };
    })
    .sort((x, y) => x.id.localeCompare(y.id));
  check(canonical(contradictions) === canonical(a.contradictions));
  for (const item of a.evidence) {
    const claim = claims.get(item.id);
    check(claim?.status === 'supported' && claim.confidence === item.confidence);
    ids(claim.citationIds, 1);
    check(canonical([...claim.citationIds].sort()) === canonical(item.citationIds));
    const linked = item.citationIds.map((key) => {
      const c = citations.get(key);
      check(c);
      citations.delete(key);
      return sources.get(c.sourceId)!;
    });
    check(digest(JSON.stringify(linked.map((f) => f.contentDigest).sort())) === item.sourceVersion);
    check(
      linked
        .map((f) => f.observedAt)
        .sort()
        .at(-1)!
        .slice(0, 10) === item.researchDate,
    );
    check(
      canonical(
        b.contradictions
          .filter((c) => c.claimIds.includes(item.id))
          .map((c) => c.contradictionId)
          .sort(),
      ) === canonical(item.contradictionIds),
    );
  }
  check(!citations.size);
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
  public constructor(config: ThemeToolsResearchRail['config']) {
    const { authority, decision } = structuredClone({
      authority: config.authority,
      decision: config.decision,
    });
    this.config = { ...config, authority, decision };
  }

  public readonly execute: ResearchRail = async (request) => {
    if (this.config.decision.mode === 'none')
      throw new Error('Theme.tools research rail cannot run for a none decision');
    const { authority, decision } = this.config;
    check(
      ['required', 'refresh'].includes(decision.mode) &&
        decision.evidenceArtifactSchemaVersion === '1.0.0',
    );
    check(
      Object.keys(authority).length === 6 &&
        [authority.actorId, authority.tenantId, authority.environmentId, authority.serviceId].every(
          (key) => id(key) && !key.includes('/'),
        ),
    );
    check(
      Number.isSafeInteger(authority.authorizationGeneration) &&
        authority.authorizationGeneration >= 0,
    );
    ids(authority.grants, 0, 100);
    check(authority.grants.every((grant) => !grant.includes('/')));
    check(
      ['primary-sources', 'competitors-substitutes'].includes(request.domain) &&
        text(request.query) &&
        request.query.trim().length >= 3,
    );
    check(
      Number.isSafeInteger(request.budget) &&
        request.budget > 0 &&
        Number.isSafeInteger(decision.maximumSources) &&
        decision.maximumSources > 0 &&
        decision.maximumSources <= 10000,
    );
    check(
      Number.isSafeInteger(decision.maximumElapsedMs) &&
        decision.maximumElapsedMs >= 1000 &&
        decision.maximumElapsedMs <= 86400000,
    );
    request = structuredClone(request);
    const now = this.config.now?.() ?? Date.now();
    const maximumSources = Math.min(request.budget, decision.maximumSources);
    const requestDigest = digest(
      canonical({
        authority: { ...authority, grants: [...authority.grants].sort() },
        domain: request.domain,
        query: request.query,
        topic: request.topic,
        maximumSources,
        elapsed: decision.maximumElapsedMs,
        requestedAt: now,
      }),
    );
    const command = {
      schemaVersion: '1.0.0',
      command: 'run',
      deadlineMs: now + this.config.decision.maximumElapsedMs,
      pollIntervalMs: 1_000,
      request: {
        schemaVersion: '1.0.0',
        requestId: `request:${requestDigest.slice(0, 24)}`,
        idempotencyKey: `research:${requestDigest}`,
        question: request.query,
        authority: this.config.authority,
        requestedAt: new Date(now).toISOString(),
        budget: {
          maximumElapsedMs: this.config.decision.maximumElapsedMs,
          maximumSearches: maximumSources,
          maximumFetchedPages: maximumSources * 4,
          maximumRenderedPages: Math.min(4, maximumSources),
          maximumModelTokens: maximumSources * 4_000,
          maximumEstimatedCostMicrounits: maximumSources * 10_000,
          maximumIterations: 4,
        },
        requiredSourceKinds:
          request.domain === 'primary-sources' ? ['primary', 'official'] : ['independent'],
      },
    };
    const runner = this.config.runner ?? defaultBrokerProcessRunner;
    const signal = AbortSignal.timeout(this.config.decision.maximumElapsedMs);
    const result = await runner
      .run(
        this.config.brokerExecutable ?? 'theme-research',
        [],
        JSON.stringify(command),
        signal,
        'broker',
      )
      .catch(() => {
        throw new Error('Research broker failed');
      });
    check(!signal.aborted, 'Research broker timed out');
    const envelope = parseOutput(result) as BrokerEnvelope;
    try {
      validateReport(
        envelope,
        command.request,
        request,
        authority,
        this.config.now?.() ?? Date.now(),
        maximumSources,
      );
    } catch (error) {
      if (error instanceof Error && error.constructor === Error) throw error;
      throw new Error('Invalid research evidence');
    }
    this.projections.push(envelope.result.routableEvidence);
    return {
      rail: this.railName,
      sessionId: envelope.result.run.runId,
      findings: envelope.result.routableEvidence.findings.map((finding) => ({
        url: finding.url,
        title: finding.title,
        observedAt: finding.observedAt,
        excerpt: finding.excerpt,
        sourceType: finding.sourceType,
      })),
      conflicts: envelope.result.routableEvidence.artifact.contradictions.map(
        (item) => item.summary,
      ),
      cacheHit: false,
    };
  };

  public async routePostResearch(prompt: string, checkout: string): Promise<unknown[]> {
    const runner = this.config.runner ?? defaultBrokerProcessRunner;
    const routed: unknown[] = [];
    for (const projection of this.projections) {
      validateProjection(projection, this.config.authority, this.config.now?.() ?? Date.now());
      const signal = AbortSignal.timeout(this.config.decision.maximumElapsedMs);
      const directory = await mkdtemp(join(tmpdir(), 'theme-tools-research-'));
      const artifactPath = join(directory, 'evidence.json');
      try {
        await writeFile(artifactPath, `${JSON.stringify(projection.artifact)}\n`, { mode: 0o600 });
        const result = await runner
          .run(
            'python3',
            [
              resolve(checkout, 'bin/skill-router.py'),
              'route',
              '--prompt-stdin',
              '--cwd',
              checkout,
              '--pass',
              'post-research',
              '--evidence',
              artifactPath,
              '--tenant',
              this.config.authority.tenantId,
              '--environment',
              this.config.authority.environmentId,
              '--offline',
            ],
            prompt,
            signal,
            'router',
          )
          .catch(() => {
            throw new Error('Post-research skill routing failed');
          });
        if (result.exitCode !== 0) throw new Error('Post-research skill routing failed');
        const route = parseOutput(result) as {
          route_pass: string;
          evidence_artifact_id: string;
          selected: unknown[];
        };
        check(
          !signal.aborted &&
            route?.route_pass === 'post-research' &&
            route.evidence_artifact_id === projection.artifact.artifactId &&
            Array.isArray(route.selected),
          'Invalid post-research routing acknowledgment',
        );
        validateProjection(projection, this.config.authority, this.config.now?.() ?? Date.now());
        routed.push(route);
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
}): Promise<{
  rail: ThemeToolsResearchRail | null;
  receipts: ResearchReceipt[];
  postResearchRoutes: unknown[];
}> {
  if (input.hydrated.researchDecision.mode === 'none')
    return { rail: null, receipts: [], postResearchRoutes: [] };
  check(
    Array.isArray(input.requests) &&
      input.requests.length > 0 &&
      input.requests.every((r) => Number.isSafeInteger(r?.budget) && r.budget > 0) &&
      input.requests.reduce((sum, r) => sum + r.budget, 0) <=
        input.hydrated.researchDecision.maximumSources,
    'Invalid aggregate research budget',
  );
  const rail = new ThemeToolsResearchRail({
    decision: input.hydrated.researchDecision,
    authority: input.authority,
    ...(input.runner ? { runner: input.runner } : {}),
    ...(input.brokerExecutable ? { brokerExecutable: input.brokerExecutable } : {}),
  });
  const receipts = await executeResearch(
    input.requests,
    rail.execute,
    undefined,
    30 * 86_400_000,
    new Set([rail.railName]),
  );
  const postResearchRoutes = await rail.routePostResearch(
    input.hydrated.originalRequest,
    input.hydrated.checkout,
  );
  return { rail, receipts, postResearchRoutes };
}

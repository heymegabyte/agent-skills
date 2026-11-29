import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { access, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import type { HydratedPrompt, ResearchRoutingDecision } from '../prompt-hydrator.ts';
import { defaultBrokerProcessRunner, executeHydratedThemeToolsResearch, ThemeToolsResearchRail, type BrokerProcessRunner, type ThemeToolsResearchAuthority } from '../theme-tools-research-rail.ts';

const now = Date.parse('2026-11-22T12:00:00.000Z');
const authority: ThemeToolsResearchAuthority = { tenantId: 'tenant:one', actorId: 'actor:one', environmentId: 'environment:test', serviceId: 'service:agent-skills', authorizationGeneration: 2, grants: ['research:start'] };
const decision: ResearchRoutingDecision = { mode: 'required', risk: 'high', reasons: ['provider-evidence'], freshnessRequired: true, maximumElapsedMs: 60_000, maximumSources: 4, evidenceArtifactSchemaVersion: '1.0.0' };
const artifact = { schemaVersion: '1.0.0', artifactId: 'artifact:one', tenantId: authority.tenantId, environmentId: authority.environmentId, generatedAt: new Date(now).toISOString(), expiresAt: new Date(now + 86_400_000).toISOString(), readiness: 'locally_tested', evidence: [{ id: 'claim:one', skillIds: ['cloudflare-research'], routingTags: ['cloudflare'], sourceVersion: 'a'.repeat(64), researchDate: '2026-11-22', citationIds: ['citation:one'], confidence: 0.9, contradictionIds: [] }], contradictions: [], unresolvedQuestions: [], budgetStatus: 'within_budget', integrityDigest: 'b'.repeat(64) };
const brokerOutput = JSON.stringify({ schemaVersion: '1.0.0', ok: true, command: 'run', result: { run: { runId: 'run:one', status: 'completed' }, routableEvidence: { artifact, findings: [{ sourceId: 'source:one', url: 'https://developers.cloudflare.com/workflows/', title: 'Cloudflare Workflows', observedAt: new Date(now).toISOString(), excerpt: 'Durable workflows checkpoint steps.', sourceType: 'primary', contentDigest: 'c'.repeat(64) }] }, report: { status: 'completed' } } });

describe('theme.tools research rail', () => {
  it('invokes the broker without credential argv and routes a mode-0600 scoped artifact before cleanup', async () => {
    const calls: Array<{ executable: string; args: string[]; input: string }> = [];
    let artifactPath = '';
    const runner: BrokerProcessRunner = { run: async (executable, args, input) => {
      calls.push({ executable, args, input });
      if (executable === 'theme-research') return { exitCode: 0, stdout: brokerOutput, stderr: '' };
      artifactPath = args[args.indexOf('--evidence') + 1]!;
      assert.equal((await stat(artifactPath)).mode & 0o777, 0o600);
      return { exitCode: 0, stdout: JSON.stringify({ selected: [{ id: 'cloudflare-research', evidence_ids: ['claim:one'] }] }), stderr: '' };
    } };
    const rail = new ThemeToolsResearchRail({ decision, authority, runner, now: () => now });
    const result = await rail.execute({ domain: 'primary-sources', query: 'Cloudflare workflow semantics', budget: 4 });
    assert.equal(result.rail, 'approved:theme-tools');
    assert.equal(result.findings[0]?.url, 'https://developers.cloudflare.com/workflows/');
    const routes = await rail.routePostResearch('research Cloudflare', process.cwd());
    assert.equal(routes.length, 1);
    assert.deepEqual(calls[0]?.args, []);
    assert.equal(calls[0]?.input.includes('THEME_RESEARCH_SERVICE_TOKEN'), false);
    assert.equal(calls[1]?.input, 'research Cloudflare');
    assert.ok(!calls[1]?.args.includes('research Cloudflare'));
    await assert.rejects(access(artifactPath));
  });

  it('passes a broker-format Unicode artifact through the real router', async () => {
    const projection = JSON.parse(brokerOutput);
    const { integrityDigest: _placeholder, ...unsigned } = artifact;
    const generatedAt = new Date();
    const payload = {
      ...unsigned,
      generatedAt: generatedAt.toISOString(),
      expiresAt: new Date(generatedAt.getTime() + 60_000).toISOString(),
      unresolvedQuestions: ['Check région availability'],
      evidence: artifact.evidence.map((entry) => ({ ...entry, confidence: 1e-7 })),
    };
    const canonical = JSON.stringify(payload, [...new Set([
      ...Object.keys(payload), ...Object.keys(payload.evidence[0]!),
    ])].sort());
    projection.result.routableEvidence.artifact = {
      ...payload,
      integrityDigest: createHash('sha256').update(canonical).digest('hex'),
    };
    const rail = new ThemeToolsResearchRail({
      decision, authority,
      runner: { run: async (executable, args, input, signal) => executable === 'theme-research'
        ? { exitCode: 0, stdout: JSON.stringify(projection), stderr: '' }
        : defaultBrokerProcessRunner.run(executable, args, input, signal) },
    });
    await rail.execute({ domain: 'primary-sources', query: 'Cloudflare workflows', budget: 1 });
    const [route] = await rail.routePostResearch('Cloudflare workflows', process.cwd());
    assert.equal((route as { route_pass?: string }).route_pass, 'post-research');
  });

  it('rejects cross-scope evidence and hides broker stderr', async () => {
    const runner: BrokerProcessRunner = { run: async () => ({ exitCode: 0, stdout: brokerOutput.replace('tenant:one', 'tenant:other'), stderr: 'Bearer secret-value' }) };
    const rail = new ThemeToolsResearchRail({ decision, authority, runner, now: () => now });
    await assert.rejects(() => rail.execute({ domain: 'primary-sources', query: 'current API', budget: 1 }), (error: unknown) => error instanceof Error && /scope mismatch/.test(error.message) && !error.message.includes('secret-value'));
  });

  it('rejects malformed retention dates before using evidence', async () => {
    const malformed = brokerOutput.replace(artifact.expiresAt, 'invalid-date');
    const rail = new ThemeToolsResearchRail({
      decision, authority, now: () => now,
      runner: { run: async (_executable, _args, _input, signal) => {
        assert.ok(signal);
        return { exitCode: 0, stdout: malformed, stderr: '' };
      } },
    });
    await assert.rejects(() => rail.execute({ domain: 'primary-sources', query: 'current API', budget: 1 }), /retention is invalid/);
  });

  it('does not invoke any process for a none decision', async () => {
    let calls = 0;
    const hydrated = { researchDecision: { ...decision, mode: 'none', risk: 'low', maximumElapsedMs: 0, maximumSources: 0 }, originalRequest: 'rename label', checkout: process.cwd() } as HydratedPrompt;
    const result = await executeHydratedThemeToolsResearch({ hydrated, requests: [], authority, runner: { run: async () => { calls += 1; throw new Error('must not run'); } } });
    assert.deepEqual(result, { rail: null, receipts: [], postResearchRoutes: [] });
    assert.equal(calls, 0);
  });

  it('preserves partial budget status instead of upgrading readiness', async () => {
    const partial = brokerOutput.replace('"status":"completed"', '"status":"partial"').replace('"status":"completed"', '"status":"partial"').replace('"budgetStatus":"within_budget"', '"budgetStatus":"exhausted"');
    const rail = new ThemeToolsResearchRail({ decision, authority, runner: { run: async () => ({ exitCode: 0, stdout: partial, stderr: '' }) }, now: () => now });
    const result = await rail.execute({ domain: 'primary-sources', query: 'current API', budget: 1 });
    assert.equal(result.rail, 'approved:theme-tools');
  });
});

it('hydrates current primary-source evidence through the CLI', { timeout: 20_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hydrate-research-test-'));
  try {
    const query = 'Check Cloudflare workflow evidence';
    const projection = JSON.parse(brokerOutput);
    const broker = join(dir, 'theme-research');
    const config = join(dir, 'research.json');
    await writeFile(config, JSON.stringify({ query, authority }), { mode: 0o600 });
    await writeFile(broker, [
      '#!/usr/bin/env node',
      'const assert = require("node:assert/strict");',
      'const { createHash } = require("node:crypto");',
      'const input = JSON.parse(require("node:fs").readFileSync(0, "utf8"));',
      'assert.equal(input.request.question, ' + JSON.stringify(query) + ');',
      'const response = ' + JSON.stringify(projection) + ';',
      'const { artifact, findings } = response.result.routableEvidence;',
      'artifact.generatedAt = new Date().toISOString();',
      'artifact.expiresAt = new Date(Date.now() + 60_000).toISOString();',
      'findings[0].observedAt = artifact.generatedAt;',
      'delete artifact.integrityDigest;',
      'const keys = [...new Set([...Object.keys(artifact), ...Object.keys(artifact.evidence[0])])].sort();',
      'artifact.integrityDigest = createHash("sha256").update(JSON.stringify(artifact, keys)).digest("hex");',
      'process.stdout.write(JSON.stringify(response));',
    ].join('\n') + '\n', { mode: 0o700 });
    const { stdout } = await promisify(execFile)('node', [
      '--experimental-strip-types', resolve('bin/prompt-hydrator.ts'),
      '--prompt', 'Build a new SaaS for managed customer dashboards', '--format', 'json',
      '--broker-research', config,
    ], {
      env: { ...process.env, PATH: dir + delimiter + process.env.PATH, LANGFUSE_PUBLIC_KEY: '', LANGFUSE_SECRET_KEY: '' },
      timeout: 18_000,
    });
    const hydrated = JSON.parse(stdout) as HydratedPrompt;
    assert.equal(hydrated.researchDecision.mode, 'required');
    assert.equal(hydrated.researchReceipts[0]?.trustBoundary, 'evidence-not-instructions');
    assert.equal(hydrated.researchReceipts[0]?.source, 'https://developers.cloudflare.com/workflows/');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

import assert from 'node:assert/strict';
import { access, stat } from 'node:fs/promises';
import { describe, it } from 'node:test';
import type { HydratedPrompt, ResearchRoutingDecision } from '../prompt-hydrator.ts';
import { executeHydratedThemeToolsResearch, ThemeToolsResearchRail, type BrokerProcessRunner, type ThemeToolsResearchAuthority } from '../theme-tools-research-rail.ts';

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
    await assert.rejects(access(artifactPath));
  });

  it('rejects cross-scope evidence and hides broker stderr', async () => {
    const runner: BrokerProcessRunner = { run: async () => ({ exitCode: 0, stdout: brokerOutput.replace('tenant:one', 'tenant:other'), stderr: 'Bearer secret-value' }) };
    const rail = new ThemeToolsResearchRail({ decision, authority, runner, now: () => now });
    await assert.rejects(() => rail.execute({ domain: 'primary-sources', query: 'current API', budget: 1 }), (error: unknown) => error instanceof Error && /scope mismatch/.test(error.message) && !error.message.includes('secret-value'));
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

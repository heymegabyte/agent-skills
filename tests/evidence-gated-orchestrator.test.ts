import { createLocalPipelineAdapters } from '../bin/local-pipeline-adapters.ts';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after } from 'node:test';
import { ArchitectureConvergenceError, SwarmIntegrationError, runEvidenceGatedPipeline, type PipelineAdapters, type PipelineInput, type ReuseProposal } from '../bin/evidence-gated-orchestrator.ts';
import { issueArchitectAssignment, type ProcessReceipt, type SchedulerAdapter } from '../bin/swarm-execution-kernel.ts';
import type { ModelFamily, Specialist } from '../bin/evidence-gated-deliberation.ts';
import { createHash } from 'node:crypto';
import { createModelOpenSpecPlanner } from '../bin/model-openspec-planner.ts';
import { createModelDeliveryVerification } from '../bin/model-delivery-verification.ts';
import { createModelOpenSpecCompiler } from '../bin/model-openspec-compiler.ts';
import { materializeLocalOpenSpec } from '../bin/local-openspec-materializer.ts';
import { createDetachedDevelopmentWorktree } from '../bin/local-development-worktree.ts';

const suiteRoot = mkdtempSync(join(tmpdir(), 'orchestrator-tests-'));
after(() => rmSync(suiteRoot, { recursive: true, force: true }));

const completedProcess = (): ProcessReceipt => ({ exitCode: 0, stdout: '', stderr: '', startedAt: '2026-11-22T00:00:00Z', finishedAt: '2026-11-22T00:00:01Z' });

function fixture() {
  const checkout = mkdtempSync(join(suiteRoot, 'governed-orchestrator-'));
  mkdirSync(join(checkout, 'openspec', 'specs', 'capability'), { recursive: true });
  mkdirSync(join(checkout, 'src'), { recursive: true });
  writeFileSync(join(checkout, 'AGENTS.md'), 'governed instructions');
  writeFileSync(join(checkout, 'src', 'app.ts'), 'export {};');
  const paths = ['openspec/proposal.md', 'openspec/design.md', 'openspec/specs/capability/spec.md', 'openspec/tasks.md'];
  const contents = [
    '# Proposal\n## Why\nCurrent behavior lacks a governed production path.\n## What Changes\nImplement the complete evidence-gated behavior.\n',
    '# Design\n**Architect Role:** assigned\n## Context\nThe pipeline needs immutable evidence and authority.\n## Goals / Non-Goals\nDeliver governed execution without fabricated proof.\n## Decisions\nUse receipt-bound contracts and fail-closed gates.\n',
    '# Specification\n### Requirement: Governed delivery\n#### Scenario: Complete bounded slice\n- **WHEN** execution is authorized\n- **THEN** evidence is retained\n',
    '# Tasks\n- [ ] [implement] Implement bounded slice (requirements: Governed delivery; scenarios: Complete bounded slice)\n',
  ];
  paths.forEach((path, index) => writeFileSync(join(checkout, path), contents[index]));
  const specialists: Specialist[] = [
    { id: 'claude-architect', expertise: ['product'], family: 'claude', architectEligible: true },
    { id: 'codex-engineer', expertise: ['product'], family: 'codex', architectEligible: false },
    { id: 'gemini-researcher', expertise: ['product'], family: 'gemini', architectEligible: false },
  ];
  return { checkout, paths, specialists };
}

function configured(checkout: string, paths: string[], calls: string[]): PipelineAdapters {
  const scheduler: SchedulerAdapter = {
    async preflight(provider, node) { calls.push(`preflight:${provider}:${node.id}`); return { ok: true }; },
    async createWorktree(node) { calls.push(`worktree:${node.id}`); return { sourceDigest: 'before' }; },
    async launch(provider, node) { calls.push(`launch:${provider}:${node.id}`); return completedProcess(); },
    async changedFiles() { return ['src/app.ts']; },
    async runAcceptance(node) { calls.push(`accept:${node.id}`); return completedProcess(); },
    async sourceDigest() { return 'accepted-source'; },
    async integrate(node, expected) { calls.push(`integrate:${node.id}`); return { sourceDigest: expected, integratedRevision: `revision-${node.id}` }; },
    async preserveForRecovery() {},
  };
  return {
    async research(request) {
      calls.push(`research:${request.domain}`);
      return { rail: 'approved:fake-research', findings: [{ url: `https://evidence.test/${request.domain}`, title: request.domain, observedAt: new Date(Date.now() - 1_000).toISOString(), excerpt: 'cited current evidence', sourceType: request.domain === 'primary-sources' ? 'primary' : 'competitor' }] };
    },
    async provider(family: ModelFamily, input: string) {
      calls.push(`provider:${family}`);
      if (input?.startsWith('{')) {
        const participant = JSON.parse(input).participant;
        calls.push(`critique:${participant.id}`);
        return { launcher: `approved:fake-${family}`, output: JSON.stringify({ family, participantId: participant.id, materialDeltas: [], dissent: [] }) };
      }
      if (input.startsWith('Enhance these instructions')) {
        const { topic } = JSON.parse(input.split('\n').at(-1)!);
        calls.push(`slice:${topic}`);
        return { launcher: `approved:fake-${family}`, output: JSON.stringify({ summary: `Principal prompt for ${topic}` }) };
      }
      calls.push(`brief:${family}`);
      return { launcher: `approved:fake-${family}`, output: JSON.stringify({ family, summary: `${family} independent brief`, recommendations: [], risks: [], decisions: [] }) };
    },
    async assignArchitect({ changeId }) {
      calls.push('assign:codex');
      const authorityEvidence = 'explicit test authority';
      const authoritySourceDigest = createHash('sha256').update(authorityEvidence).digest('hex');
      return issueArchitectAssignment({ changeId, architectFamily: 'codex', architectIdentity: 'codex-architect', assignedBy: 'owner', authorityEvidence, authoritySourceDigest, assignedAt: '2026-11-22T00:00:00Z' }, { digest: authoritySourceDigest });
    },
    async compileOpenSpec() {
      calls.push('compile:openspec');
      return {
        artifacts: paths.map((path, index) => ({ kind: (['proposal', 'design', 'spec', 'tasks'] as const)[index], path, content: readFileSync(join(checkout, path), 'utf8'), requirements: ['REQ-1'], scenarios: ['SCENARIO-1'], traceabilityIds: ['implement'] })),
        nodes: [{ id: 'implement', title: 'Implement bounded slice', dependsOn: [], provider: 'opencode-deepseek' as const, classification: 'bounded' as const, worktree: 'swarm-implement', branch: 'swarm/implement', port: 4100, ownedPaths: ['src/app.ts'], acceptance: [{ command: 'node', args: ['--test'] }] }],
      };
    },
    scheduler,
    async verify({ contract, executions }) {
      calls.push('verify:adversarial');
      const receipt = (reviewerFamily: 'claude' | 'gemini') => ({ reviewerFamily, launcher: `approved:fake-${reviewerFamily}`, inputDigest: 'a'.repeat(64), outputDigest: 'b'.repeat(64), reviewedContractDigest: contract.contractDigest, passed: true });
      return { passed: executions.every((execution) => execution.status === 'integrated'), receipts: [receipt('claude'), receipt('gemini')] };
    },
  };
}

function input(checkout: string, specialists: Specialist[]): PipelineInput {
  return {
    prompt: 'Build product workflow', checkout, changeId: 'governed-change', sourceRevision: 'abc1234', specialists,
    trustedAuthoritySourceDigest: createHash('sha256').update('explicit test authority').digest('hex'),
    requiredEvidence: ['repository-instructions', 'source-tests', 'primary-sources', 'competitors-substitutes'],
    researchRequests: [
      { domain: 'primary-sources' as const, query: 'official product documentation', budget: 2 },
      { domain: 'competitors-substitutes' as const, query: 'product competitors', budget: 2 },
    ],
    conferenceSeed: 'stable-test-seed',
    approvedResearchRails: ['approved:fake-research'],
  };
}

test('composition root executes the receipt-gated production sequence through verification', async () => {
  const { checkout, paths, specialists } = fixture(); const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const provider = adapters.provider;
  adapters.routeSliceSkills = async ({ topic }) => [{ id: 'verification', guidance: `Verify ${topic}` }];
  adapters.provider = (family, request) => {
    if (request.startsWith('Enhance these instructions')) {
      const { topic, skills } = JSON.parse(request.split('\n').at(-1)!);
      assert.deepEqual(skills, [{ id: 'verification', guidance: `Verify ${topic}` }]);
    }
    return provider(family, request);
  };
  const { assignArchitect, compileOpenSpec } = adapters;
  let architectEvidenceDigest: string | undefined;
  adapters.assignArchitect = (request) => {
    assert.equal(request.hydratedBrief.evidence.intake.prompt, request.prompt);
    assert.equal(request.hydratedBrief.evidence.research.length, 2);
    assert.deepEqual(request.hydratedBrief.slices.map(({ topic }) => topic), ['official product documentation', 'product competitors']);
    for (const [index, slice] of request.hydratedBrief.slices.entries()) {
      assert.deepEqual(slice.researchDigests, [request.hydratedBrief.evidence.research[index].digest]);
      assert.equal(slice.brief, `Principal prompt for ${slice.topic}`);
      assert.deepEqual(slice.skillDigests, [{
        id: 'verification',
        digest: createHash('sha256').update(JSON.stringify(`Verify ${slice.topic}`)).digest('hex'),
      }]);
    }
    assert.equal(request.hydratedBrief.synthesis.briefs.length, 3);
    assert.equal(request.hydratedBrief.synthesis.receipts.length, 3);
    architectEvidenceDigest = request.evidenceDigest;
    request.hydratedBrief.synthesis.briefs.length = 0;
    return assignArchitect(request);
  };
  adapters.compileOpenSpec = (request) => {
    assert.equal(request.hydratedBrief.synthesis.briefs.length, 3);
    assert.equal(request.evidenceDigest, architectEvidenceDigest);
    assert.equal(createHash('sha256').update(JSON.stringify(request.hydratedBrief)).digest('hex'), request.evidenceDigest);
    return compileOpenSpec(request);
  };
  const result = await runEvidenceGatedPipeline(input(checkout, specialists), adapters);
  assert.equal(result.contract.evidenceDigest, architectEvidenceDigest);
  assert.ok(result.contract.nodes[0].workerPrompt?.includes(result.contract.artifacts.find(({ kind }) => kind === 'tasks')!.content));
  assert.equal(result.status, 'complete');
  assert.equal(result.state.phase, 'complete');
  assert.equal(result.state.receipts.length, 13);
  assert.deepEqual(calls.slice(0, 2), ['research:primary-sources', 'research:competitors-substitutes']);
  assert.ok(calls.indexOf('slice:product competitors') < calls.indexOf('brief:gemini'));
  assert.ok(calls.indexOf('brief:gemini') < calls.indexOf('critique:claude-architect'));
  assert.ok(calls.indexOf('compile:openspec') < calls.indexOf('launch:opencode-deepseek:implement'));
  assert.ok(calls.indexOf('integrate:implement') < calls.indexOf('verify:adversarial'));
  assert.equal(result.conferenceResolution.lead.family, 'codex');
  assert.equal(result.conferenceResolution.exchanges.length, 3);
});

test('composition root applies the host pre-integration review gate', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  adapters.schedulerOptions = {
    concurrency: 1,
    async reviewBeforeIntegration(node, receipt) {
      calls.push(`review:${node.id}`);
      return { approved: true, reviewer: 'independent-host-review', sourceDigest: receipt.sourceDigestAfter! };
    },
  };

  const result = await runEvidenceGatedPipeline(input(checkout, specialists), adapters);

  assert.equal(result.executions[0].review?.reviewer, 'independent-host-review');
  assert.ok(calls.indexOf('accept:implement') < calls.indexOf('review:implement'));
  assert.ok(calls.indexOf('review:implement') < calls.indexOf('integrate:implement'));
});

test('a recovered execution attempt remains in history without blocking verification', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const compile = adapters.compileOpenSpec;
  const launch = adapters.scheduler.launch;
  let attempts = 0;
  adapters.compileOpenSpec = async (request) => {
    const compiled = await compile(request);
    return { ...compiled, nodes: compiled.nodes.map((node) => ({ ...node, maxAttempts: 2 })) };
  };
  adapters.scheduler.launch = (...args) => ++attempts === 1
    ? Promise.resolve({ ...completedProcess(), exitCode: 1 })
    : launch(...args);

  const result = await runEvidenceGatedPipeline(input(checkout, specialists), adapters);

  assert.equal(result.status, 'complete');
  assert.deepEqual(result.executions.map(({ attempt, status }) => ({ attempt, status })), [
    { attempt: 1, status: 'failed' },
    { attempt: 2, status: 'integrated' },
  ]);
  assert(calls.includes('verify:adversarial'));
});

test('low-risk pipeline completes with one provider through labeled sequential responsibilities', async () => {
  const { checkout, paths } = fixture(); const calls: string[] = [];
  const specialists: Specialist[] = [{ id: 'codex-only', expertise: ['product', 'architecture'], family: 'codex', architectEligible: true }];
  const request = {
    ...input(checkout, specialists),
    providerCapabilitySnapshot: {
      claude: { installed: true, authenticated: false, available: false },
      codex: { installed: true, authenticated: true, available: true },
      gemini: { installed: false, authenticated: false, available: false },
    },
    providerSlotLimits: { codex: 1 },
  };
  const adapters = configured(checkout, paths, calls);
  const provider = adapters.provider;
  let active = 0;
  let peak = 0;
  adapters.provider = async (...args) => {
    active += 1;
    peak = Math.max(peak, active);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1));
      return await provider(...args);
    } finally {
      active -= 1;
    }
  };
  adapters.verify = async ({ contract, executions }) => ({
    passed: executions.every((execution) => execution.status === 'integrated'),
    receipts: [{ reviewerFamily: 'codex', launcher: 'approved:codex-subscription', inputDigest: 'a'.repeat(64), outputDigest: 'b'.repeat(64), reviewedContractDigest: contract.contractDigest, passed: true }],
  });
  const result = await runEvidenceGatedPipeline(request, adapters);
  assert.equal(result.status, 'complete');
  assert.equal(peak, 1);
  assert.equal(result.conferenceExecution.mode, 'sequential-single-agent');
  assert.equal(result.conferenceExecution.independent, false);
  assert.match(result.conferenceExecution.limitation ?? '', /not independent evidence/);
  assert.equal(result.conferenceResolution.lead.family, 'codex');
  assert.equal(result.conferenceResolution.exchanges.length, 3);
  assert.ok(!calls.some((call) => call === 'provider:claude' || call === 'provider:gemini'));
});

test('protected work blocks before provider calls when one family lacks evidence', async () => {
  const { checkout, paths, specialists } = fixture();
  specialists[1].architectEligible = true;
  const calls: string[] = [];
  const request = {
    ...input(checkout, specialists), prompt: 'rotate OAuth credentials',
    riskReview: {
      authorized: true, authorityEvidence: 'owner', grantedScopes: ['auth-security' as const],
      reviewerFamilies: ['codex' as const, 'claude' as const], passed: true, evidence: ['one'],
    },
  };
  await assert.rejects(runEvidenceGatedPipeline(request, configured(checkout, paths, calls)), /attributable risk review/);
  assert.deepEqual(calls, []);
});

test('high-risk conference invokes two distinct architect participants through approved provider calls', async () => {
  const { checkout, paths } = fixture(); const calls: string[] = [];
  const specialists: Specialist[] = [
    { id: 'claude-architect', expertise: ['security'], family: 'claude', architectEligible: true },
    { id: 'codex-architect', expertise: ['security'], family: 'codex', architectEligible: true },
    { id: 'gemini-researcher', expertise: ['security'], family: 'gemini', architectEligible: false },
  ];
  const request = {
    ...input(checkout, specialists), prompt: 'Design security architecture',
    riskReview: {
      authorized: true,
      authorityEvidence: 'receipt:explicit-test-authority',
      grantedScopes: ['auth-security' as const],
      reviewerFamilies: ['codex' as const, 'claude' as const],
      passed: true,
      evidence: ['review:codex', 'review:claude'],
    },
  };
  await runEvidenceGatedPipeline(request, configured(checkout, paths, calls));
  assert.ok(calls.includes('critique:claude-architect'));
  assert.ok(calls.includes('critique:codex-architect'));
});

test('production entrypoint requires mandatory research domains and explicit rail allowlist', async () => {
  const { checkout, paths, specialists } = fixture();
  const base = input(checkout, specialists);
  await assert.rejects(() => runEvidenceGatedPipeline({ ...base, approvedResearchRails: [] }, configured(checkout, paths, [])), /explicit approved research rail allowlist/);
  await assert.rejects(() => runEvidenceGatedPipeline({ ...base, requiredEvidence: ['repository-instructions', 'source-tests', 'primary-sources'] }, configured(checkout, paths, [])), /competitors-substitutes/);
});

test('production pipeline rejects unresolved research conflicts and unbound dissent resolution', async () => {
  const { checkout, paths, specialists } = fixture();
  const conflicted = configured(checkout, paths, []);
  const baseResearch = conflicted.research;
  conflicted.research = async (request) => ({ ...(await baseResearch(request)), conflicts: ['sources materially disagree'] });
  await assert.rejects(() => runEvidenceGatedPipeline(input(checkout, specialists), conflicted), /unresolved research conflict/);

  const tampered = configured(checkout, paths, []);
  const baseProvider = tampered.provider;
  tampered.provider = async (family, providerInput) => {
    const result = await baseProvider(family, providerInput);
    if (!providerInput.startsWith('{')) return result;
    const parsed = JSON.parse(result.output);
    parsed.dissent = [{ topic: 'authority', position: 'retain server check', evidence: ['receipt'], resolutionOwner: parsed.participantId, providerReceipt: 'forged' }];
    return { ...result, output: JSON.stringify(parsed) };
  };
  await assert.rejects(() => runEvidenceGatedPipeline(input(checkout, specialists), tampered), /not bound to the approved provider call/);

  const calls: string[] = [];
  const stalled = configured(checkout, paths, calls);
  const original = stalled.provider;
  stalled.provider = async (family, providerInput) => {
    const result = await original(family, providerInput);
    if (!providerInput.startsWith('{')) return result;
    const { round, unresolvedDissent } = JSON.parse(providerInput);
    const finding = { topic: 'coverage', position: 'Verify blank input', evidence: ['fixture'] };
    if (round === 3) assert.deepEqual(unresolvedDissent, [finding]);
    const output = { ...JSON.parse(result.output), dissent: round === 1 ? [finding] : [] };
    return { ...result, sessionId: `session-${round}-${family}`, output: '```json\n' + JSON.stringify(output) + '\n```' };
  };
  await assert.rejects(runEvidenceGatedPipeline({ ...input(checkout, specialists), maxCritiqueRounds: 3 }, stalled), (error) => {
    assert.ok(error instanceof ArchitectureConvergenceError);
    assert.equal(error.fixedPoint.rounds.length, 3);
    assert.equal(error.fixedPoint.dissent[0].position, 'Verify blank input');
    assert.ok(error.critiqueReceipts.every(({ sessionId }) => sessionId));
    return true;
  });
  assert.ok(!calls.includes('compile:openspec'));

  const combined = configured(checkout, paths, []);
  const launchCombined = combined.provider;
  combined.provider = async (family, prompt) => {
    const response = await launchCombined(family, prompt);
    if (!prompt.startsWith('{')) return response;
    const { responsibility } = JSON.parse(prompt);
    if (responsibility !== 'architecture-verification') return response;
    return { ...response, output: JSON.stringify({
      ...JSON.parse(response.output),
      dissent: [{ topic: 'coverage', position: 'Verify blank input', evidence: ['fixture'], resolutionOwner: 'codex-engineer' }],
    }) };
  };
  const twoFamilies = specialists.filter(({ family }) => family !== 'gemini');
  assert.equal((await runEvidenceGatedPipeline(input(checkout, twoFamilies), combined)).status, 'complete');
});

test('composition root fails closed when any production adapter is absent', async () => {
  const { checkout, specialists } = fixture();
  await assert.rejects(() => runEvidenceGatedPipeline(input(checkout, specialists), {}), /missing research adapter/);
});

test('planning or successful launch cannot complete without integration and verification receipts', async () => {
  const { checkout, paths, specialists } = fixture(); const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  adapters.scheduler.integrate = async () => ({ sourceDigest: 'different-source' });
  await assert.rejects(() => runEvidenceGatedPipeline(input(checkout, specialists), adapters), /did not integrate every node/);

  const second = configured(checkout, paths, []);
  second.verify = async () => ({ passed: true, receipts: [] });
  await assert.rejects(() => runEvidenceGatedPipeline(input(checkout, specialists), second), /missing verification receipts/);
});

test('cross-family verification rejects a single family and forged receipts', async () => {
  const { checkout, paths, specialists } = fixture();
  const single = configured(checkout, paths, []);
  single.verify = async ({ contract }) => ({ passed: true, receipts: [{ reviewerFamily: 'claude', launcher: 'approved:claude', inputDigest: 'a'.repeat(64), outputDigest: 'b'.repeat(64), reviewedContractDigest: contract.contractDigest, passed: true }] });
  await assert.rejects(() => runEvidenceGatedPipeline(input(checkout, specialists), single), /two distinct frontier model families/);

  const forged = configured(checkout, paths, []);
  forged.verify = async ({ contract }) => ({ passed: true, receipts: [
    { reviewerFamily: 'claude', launcher: 'approved:claude', inputDigest: 'not-a-digest', outputDigest: 'b'.repeat(64), reviewedContractDigest: contract.contractDigest, passed: true },
    { reviewerFamily: 'gemini', launcher: 'approved:gemini', inputDigest: 'a'.repeat(64), outputDigest: 'b'.repeat(64), reviewedContractDigest: contract.contractDigest, passed: true },
  ] });
  await assert.rejects(() => runEvidenceGatedPipeline(input(checkout, specialists), forged), /Invalid cross-family verification receipt/);
});

test('invalid slice synthesis prevents architecture assignment and execution', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const provider = adapters.provider;
  adapters.provider = (family, request) => request.startsWith('Enhance these instructions')
    ? Promise.resolve({ launcher: 'approved:fixture', output: '{"summary":" "}' })
    : provider(family, request);
  await assert.rejects(() => runEvidenceGatedPipeline(input(checkout, specialists), adapters), /Invalid prompt synthesis brief/);
  assert.ok(!calls.some((call) => /^(assign|compile|launch):/.test(call)));
});

test('automatic topic planning researches and synthesizes separate requested outcomes', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const provider = adapters.provider;
  const compile = adapters.compileOpenSpec;
  const prompt = 'Build a product catalog and add shipment tracking';
  adapters.provider = (family, request) => {
    if (!request.startsWith('Decompose the user request')) return provider(family, request);
    assert.equal(family, 'codex');
    assert.equal(JSON.parse(request.split('\n').at(-1)!).intake.prompt, prompt);
    return Promise.resolve({
      launcher: 'approved:fixture-codex', sessionId: 'topic-session',
      output: JSON.stringify([
        { topic: 'Product catalog', primaryQuery: 'catalog documentation', alternativesQuery: 'catalog alternatives' },
        { topic: 'Shipment tracking', primaryQuery: 'shipment documentation', alternativesQuery: 'shipment alternatives' },
      ]),
    });
  };
  adapters.compileOpenSpec = (request) => {
    assert.equal(request.hydratedBrief.evidence.research.length, 4);
    assert.equal(request.hydratedBrief.evidence.topicPlanReceipt?.sessionId, 'topic-session');
    assert.equal(request.hydratedBrief.evidence.topicPlanReceipt?.launcher, 'approved:fixture-codex');
    assert.deepEqual(request.hydratedBrief.slices.map(({ topic }) => topic), ['Product catalog', 'Shipment tracking']);
    assert.ok(request.hydratedBrief.slices.every(({ researchDigests }) => researchDigests.length === 2));
    return compile(request);
  };
  await runEvidenceGatedPipeline({ ...input(checkout, specialists), prompt, researchRequests: undefined }, adapters);
});

test('production compilation refuses to spread a change across implementation nodes', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const compile = adapters.compileOpenSpec;
  adapters.compileOpenSpec = async (request) => {
    const compiled = await compile(request);
    return { ...compiled, nodes: [...compiled.nodes, { ...compiled.nodes[0], id: 'docs' }] };
  };
  await assert.rejects(() => runEvidenceGatedPipeline(input(checkout, specialists), adapters), /exactly one implementation node/);
  assert.ok(!calls.some((call) => call.startsWith('launch:')));
});

test('reuse extraction overlaps implementation and supplies OpenSpec findings before verification', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const { launch } = adapters.scheduler;
  let startExtraction!: () => void;
  let startImplementation!: () => void;
  const extractionStarted = new Promise<void>((resolve) => { startExtraction = resolve; });
  const implementationStarted = new Promise<void>((resolve) => { startImplementation = resolve; });
  adapters.scheduler.launch = async (...args) => {
    startImplementation();
    await extractionStarted;
    return launch(...args);
  };
  adapters.extractReuse = async ({ contract }) => {
    startExtraction();
    await implementationStarted;
    calls.push('reuse:captured');
    return {
      ownerSession: 'fixture-reuse-owner',
      reviewedContractDigest: contract.contractDigest,
      findings: [{ destination: 'agent-skills', proposalPath: 'openspec/changes/reuse-fixture/proposal.md', evidence: ['Shared verification pattern'] }],
    };
  };
  const result = await runEvidenceGatedPipeline(input(checkout, specialists), adapters);
  assert.equal(result.reuseExtraction?.findings[0].destination, 'agent-skills');
  assert.ok(calls.indexOf('reuse:captured') < calls.indexOf('verify:adversarial'));
});

test('architect output queues all compiled changes and verifies each against its own contract', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const { compileOpenSpec, verify } = adapters;
  adapters.compileOpenSpec = async (request) => {
    const primary = await compileOpenSpec(request);
    const { schemaVersion: _, receiptDigest: __, ...authority } = request.assignment;
    const assignment = issueArchitectAssignment({ ...authority, changeId: 'follow-up' }, { digest: authority.authoritySourceDigest });
    const artifacts = primary.artifacts.map((artifact) => {
      const path = `follow-up-${artifact.path.replaceAll('/', '-')}`;
      const content = artifact.kind === 'tasks' ? artifact.content.replace('[implement]', '[follow-up]') : artifact.content;
      writeFileSync(join(checkout, path), content);
      return { ...artifact, path, content };
    });
    return {
      ...primary,
      additionalChanges: [{
        assignment, artifacts, dependsOn: [request.changeId],
        nodes: [{ ...primary.nodes[0], id: 'follow-up', branch: 'swarm/follow-up', worktree: 'follow-up', port: 4200, ownedPaths: ['src/follow-up.ts'] }],
      }],
    };
  };
  adapters.scheduler.changedFiles = async (node) => node.ownedPaths;
  adapters.verify = (request) => {
    assert.deepEqual(request.executions.map(({ nodeId }) => nodeId), request.contract.nodes.map(({ id }) => id));
    return verify(request);
  };
  adapters.extractReuse = async ({ contract }) => ({
    ownerSession: `fixture-reuse-${contract.changeId}`, reviewedContractDigest: contract.contractDigest, findings: [],
  });
  const result = await runEvidenceGatedPipeline(input(checkout, specialists), adapters);
  assert.deepEqual(result.contracts.map(({ changeId }) => changeId), ['governed-change', 'follow-up']);
  assert.deepEqual(result.reuseExtractions.map(({ reviewedContractDigest }) => reviewedContractDigest), result.contracts.map(({ contractDigest }) => contractDigest));
  assert.equal(new Set(result.verificationReceipts.map(({ reviewedContractDigest }) => reviewedContractDigest)).size, 2);
  assert.ok(calls.indexOf('integrate:implement') < calls.indexOf('launch:opencode-deepseek:follow-up'));
});

test('an admitted improvement must appear in the OpenSpec artifacts before dispatch', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const compile = adapters.compileOpenSpec;
  adapters.assessImprovements = async () => ({
    policy: { confidenceFloor: 0.8, valueFloor: 0.5, maxCost: 1, maxWip: 1 },
    candidates: [{
      id: 'reuse', title: 'Reuse the validator', summary: 'Both workflows use the same validator',
      evidence: 1, expectedValue: 1, novelty: 1, reversibility: 1, verifiability: 1, cost: 0.1, risk: 0,
      evidenceIds: ['repo-fixture'], authority: { decision: 'allowed', evidenceIds: ['request-fixture'] },
      verification: { method: 'Exercise both workflows', objective: true },
      conflictsWith: [], affectedPaths: ['src/app.ts'], packages: [], acceptanceCriteria: ['Both workflows pass'],
    }],
  });
  const originalArtifacts = paths.map((path) => readFileSync(join(checkout, path), 'utf8'));
  let swapTaskIds = true;
  let includeImprovement = false;
  adapters.compileOpenSpec = async (request) => {
    if (!request.admittedImprovements?.length) return compile(request);
    assert.equal(request.admittedImprovements.length, 1);
    const [improvement] = request.admittedImprovements!;
    assert.equal(improvement.title, 'Reuse the validator');
    const compiled = await compile(request);
    if (includeImprovement) {
      for (const artifact of compiled.artifacts) {
        if (artifact.kind === 'spec') artifact.content += `\n### Requirement: ${improvement.id} — ${improvement.title}\n\n#### Scenario: Reuse checked\n`;
        if (artifact.kind === 'tasks') artifact.content += `\n- [ ] [${improvement.tasks[0].id}] Verify reuse. (requirements: ${improvement.id} — ${improvement.title}; scenarios: Reuse checked)\n`;
        if (swapTaskIds && artifact.kind === 'tasks') {
          artifact.content = artifact.content.replace('[implement]', '[temporary]')
            .replace(`[${improvement.tasks[0].id}]`, '[implement]').replace('[temporary]', `[${improvement.tasks[0].id}]`);
        }
        writeFileSync(join(checkout, artifact.path), artifact.content);
      }
    }
    return compiled;
  };
  const request = { ...input(checkout, specialists), sourceRevision: 'a'.repeat(40) };
  await assert.rejects(() => runEvidenceGatedPipeline(request, adapters), /Admitted improvement .* is missing/);
  assert.ok(!calls.some((call) => call.startsWith('launch:')));
  includeImprovement = true;
  await assert.rejects(() => runEvidenceGatedPipeline(request, adapters), /Admitted improvement .* is missing/);
  assert.ok(!calls.some((call) => call.startsWith('launch:')));
  paths.forEach((path, index) => writeFileSync(join(checkout, path), originalArtifacts[index]));
  swapTaskIds = false;
  const result = await runEvidenceGatedPipeline(request, adapters);
  assert.equal(result.status, 'complete');
  assert.match(result.contract.nodes[0].workerPrompt ?? '', /Verify reuse/);
  paths.forEach((path, index) => writeFileSync(join(checkout, path), originalArtifacts[index]));
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' }).trim();
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', 'Integration fixture');
  const integratedRevision = git('rev-parse', 'HEAD');
  adapters.scheduler.integrate = async (_, sourceDigest) => ({ sourceDigest, integratedRevision });
  let nextRevision = 'b'.repeat(40);
  const assess = adapters.assessImprovements;
  adapters.assessImprovements = undefined;
  const refreshRounds: number[] = [];
  const validReview = {
    launcher: 'approved:review', sessionId: 'reviewer', evidenceIds: ['initial-evidence'],
    requestDigest: 'sha256:' + 'a'.repeat(64), responseDigest: 'sha256:' + 'b'.repeat(64),
  };
  let reviewReceipt = validReview;
  adapters.refreshImprovements = async ({ round, executions }) => {
    refreshRounds.push(round);
    assert.ok(executions.some(({ status }) => status === 'integrated'));
    const { candidates, policy } = await assess!({} as never);
    return {
      next: { ...request, changeId: 'improvement-wave', sourceRevision: nextRevision },
      ...(round === 1 && { reviewReceipt }),
      candidates: round === 1 ? candidates : [],
      policy,
      refresh: {
        evidenceIds: [round < 3 ? 'initial-evidence' : 'updated-evidence'],
        coverageIds: ['fixture-coverage'],
        refreshedAt: new Date().toISOString(),
      },
    };
  };
  for (const invalid of [
    { launcher: 'approved:' }, { sessionId: ' ' }, { requestDigest: 'bad' }, { responseDigest: 'bad' },
    { evidenceIds: ['wrong'] }, { evidenceIds: ['initial-evidence', 'initial-evidence'] },
  ]) {
    reviewReceipt = { ...validReview, ...invalid };
    await assert.rejects(runEvidenceGatedPipeline(request, adapters), /Invalid improvement review receipt/);
  }
  reviewReceipt = validReview;
  await assert.rejects(() => runEvidenceGatedPipeline(request, adapters), /current integrated Git revision/);
  refreshRounds.length = 0;
  nextRevision = integratedRevision;
  const withWave = await runEvidenceGatedPipeline(request, adapters);
  assert.deepEqual(refreshRounds, [1, 2, 3, 4]);
  assert.deepEqual(withWave.contracts.map(({ changeId }) => changeId), [request.changeId, 'improvement-wave']);
  assert.match(withWave.contracts[1].nodes[0].workerPrompt ?? '', /Verify reuse/);
});

test('configured proposal capture invokes a dedicated provider and records cited reuse', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const provider = adapters.provider;
  const roots = {
    'agent-skills': mkdtempSync(join(suiteRoot, 'reuse-skills-')),
    'theme.tools': mkdtempSync(join(suiteRoot, 'reuse-theme-')),
    'install.doctor': mkdtempSync(join(suiteRoot, 'reuse-install-')),
  };
  adapters.reuseProposalRoots = roots;
  adapters.provider = async (family, request) => {
    if (!request.startsWith('Review the OpenSpec evidence')) return provider(family, request);
    return {
      launcher: 'approved:fixture-reuse', sessionId: 'reuse-session-1',
      output: JSON.stringify(Object.keys(roots).map((destination) => ({
        destination, title: 'Share verification guidance', problem: 'Guidance is duplicated',
        benefit: 'One source', scope: 'Agent verification guidance', priority: 'high', dependencies: ['Confirm ownership'], acceptance: 'Both routes resolve to the same guidance',
        evidence: [paths[0]],
      }))),
    };
  };
  const result = await runEvidenceGatedPipeline(input(checkout, specialists), adapters);
  assert.equal(result.reuseExtraction?.ownerSession, 'reuse-session-1');
  assert.equal(result.reuseExtraction?.findings.length, 3);
  for (const finding of result.reuseExtraction!.findings) {
    const text = readFileSync(join(roots[finding.destination], finding.proposalPath), 'utf8');
    assert.match(text, /Guidance is duplicated/);
    assert.match(text, /## Priority\n\nhigh\n/);
    assert.match(text, /## Dependencies\n\n- Confirm ownership/);
    assert.ok(text.includes(paths[0]));
  }
  const repeated = await runEvidenceGatedPipeline(input(checkout, specialists), adapters);
  assert.deepEqual(repeated.reuseExtraction?.findings, result.reuseExtraction?.findings);
});

test('a forged architect assignment fails before OpenSpec compilation', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const assign = adapters.assignArchitect;
  adapters.assignArchitect = async (request) => ({
    ...await assign(request), architectIdentity: 'unverified-architect',
  });
  await assert.rejects(() => runEvidenceGatedPipeline(input(checkout, specialists), adapters), /Architect assignment digest mismatch/);
  assert.ok(!calls.includes('compile:openspec'));
});

test('an authorized but unavailable architect cannot start OpenSpec compilation', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const assign = adapters.assignArchitect;
  adapters.assignArchitect = async (request) => {
    const assignment = await assign(request);
    const { changeId, architectIdentity, assignedBy, authorityEvidence, authoritySourceDigest, assignedAt } = assignment;
    return issueArchitectAssignment({ changeId, architectFamily: 'antigravity', architectIdentity, assignedBy, authorityEvidence, authoritySourceDigest, assignedAt }, { digest: authoritySourceDigest });
  };
  for (const status of [
    {}, { antigravity: { available: false } }, { agy: { available: false } },
    { agy: { available: true, authenticated: false } },
    { agy: { available: false }, antigravity: { available: true } },
    { agy: { available: true }, antigravity: { installed: false } },
  ]) {
    await assert.rejects(() => runEvidenceGatedPipeline({
      ...input(checkout, specialists),
      providerCapabilitySnapshot: { codex: { available: true }, ...status },
    }, adapters), /Architect provider is unavailable: antigravity/);
    assert.ok(!calls.includes('compile:openspec'));
  }
});

test('an unavailable architect on an additional change prevents all worker launches', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const snapshot = { codex: { available: true }, agy: { available: false } };
  const compile = adapters.compileOpenSpec;
  adapters.compileOpenSpec = async (request) => {
    const primary = await compile(request);
    snapshot.agy.available = true;
    const { schemaVersion: _, receiptDigest: __, ...authority } = request.assignment;
    const assignment = issueArchitectAssignment({
      ...authority, changeId: 'follow-up', architectFamily: 'antigravity', architectIdentity: 'antigravity-architect',
    }, { digest: authority.authoritySourceDigest });
    return { ...primary, additionalChanges: [{ ...primary, assignment }] };
  };

  await assert.rejects(() => runEvidenceGatedPipeline({
    ...input(checkout, specialists),
    providerCapabilitySnapshot: snapshot,
  }, adapters), /Architect provider is unavailable: antigravity/);
  assert.ok(calls.includes('compile:openspec'));
  assert.ok(calls.every((call) => !call.startsWith('launch:')));
});

test('accepted implementation reuse is reviewed before integration and captured afterward', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const provider = adapters.provider;
  const proposals: ReuseProposal[] = [];
  adapters.captureReuseProposal = async (proposal) => {
    assert.ok(calls.includes('integrate:implement'));
    proposals.push(proposal);
    return 'openspec/changes/shared-component/proposal.md';
  };
  adapters.scheduler.readAcceptedReuseEvidence = async (_node, receipt) => ({
    sourceDigest: receipt.sourceDigestAfter!,
    excerpts: { 'src/app.ts': 'export const sharedComponent = true;' },
  });
  adapters.provider = async (family, request) => {
    if (!request.startsWith('Review the OpenSpec evidence')) return provider(family, request);
    const { evidence } = JSON.parse(request.split('\n').at(-1)!);
    const path = Object.keys(evidence).find((key) => key.endsWith(':src/app.ts'));
    if (path) {
      assert.ok(!calls.includes('integrate:implement'));
      assert.equal(evidence[path], 'export const sharedComponent = true;');
    }
    return { launcher: 'approved:fixture-reuse', sessionId: 'implementation-reuse', output: '```json\n' + JSON.stringify(path ? [{
      destination: 'theme.tools', title: 'Share component', problem: 'Repeated behavior', benefit: 'One source',
      scope: 'Component export', priority: 'high', dependencies: [], acceptance: 'Consumers use the export', evidence: [path],
    }] : []) + '\n```' };
  };
  const run = () => runEvidenceGatedPipeline(input(checkout, specialists), adapters);
  const result = await run();
  assert.equal(result.reuseExtractions[1].findings.length, 1);
  assert.match(proposals[0].evidence[0], /:src\/app\.ts$/);

  calls.length = 0;
  adapters.captureReuseProposal = async () => 'missing.md';
  await assert.rejects(run, /Invalid reuse proposal path/);
  assert.ok(!calls.includes('verify:adversarial'));

  calls.length = 0;
  adapters.scheduler.readAcceptedReuseEvidence = async (_node, receipt) => ({
    sourceDigest: receipt.sourceDigestAfter!,
    excerpts: { 'src/unowned.ts': 'unowned' },
  });
  await assert.rejects(run, /did not integrate/);
  assert.ok(!calls.includes('integrate:implement'));
  assert.equal(proposals.length, 1);

  adapters.scheduler.readAcceptedReuseEvidence = async () => ({
    sourceDigest: 'stale-source',
    excerpts: { 'src/app.ts': 'stale' },
  });
  await assert.rejects(run, /did not integrate/);
  assert.ok(!calls.includes('integrate:implement'));
  assert.equal(proposals.length, 1);
});

test('a host reuse reader without a writer fails before research or provider calls', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  adapters.scheduler.readAcceptedReuseEvidence = async () => {
    throw new Error('The accepted-source reader should never run');
  };
  await assert.rejects(
    () => runEvidenceGatedPipeline(input(checkout, specialists), adapters),
    /Accepted-source reuse requires a proposal writer/,
  );
  assert.deepEqual(calls, []);
});

test('materialized OpenSpec commit becomes the frozen worker base', async () => {
  const { checkout, paths, specialists } = fixture();
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' }).trim();
  const commit = (message: string) => git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', message);
  git('init', '-q');
  git('add', 'AGENTS.md', 'src');
  commit('Base');
  const sourceRevision = git('rev-parse', 'HEAD');
  git('add', 'openspec');
  commit('Materialize OpenSpec');
  const materializedRevision = git('rev-parse', 'HEAD');
  const adapters = configured(checkout, paths, []);
  const compile = adapters.compileOpenSpec;
  adapters.compileOpenSpec = async (job) => ({ ...await compile(job), materializedRevision });
  const request = { ...input(checkout, specialists), sourceRevision };
  const result = await runEvidenceGatedPipeline(request, adapters);
  assert.equal(result.contract.frozenBaseRevision, materializedRevision);
  assert.equal(result.contract.researchedSourceRevision, sourceRevision);

  await assert.rejects(runEvidenceGatedPipeline({ ...request, sourceRevision: 'HEAD' }, adapters), /direct Git commit/);
  const other = join(suiteRoot, 'other-materialization');
  execFileSync('git', ['clone', '-q', checkout, other]);
  execFileSync('git', ['-C', other, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '--allow-empty', '-qm', 'Foreign']);
  const foreign = execFileSync('git', ['-C', other, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const before = { ...process.env };
  try {
    Object.assign(process.env, { GIT_DIR: join(other, '.git'), GIT_WORK_TREE: other });
    assert.equal((await runEvidenceGatedPipeline(request, adapters)).contract.frozenBaseRevision, materializedRevision);
    adapters.compileOpenSpec = async (job) => ({ ...await compile(job), materializedRevision: foreign });
    await assert.rejects(runEvidenceGatedPipeline(request, adapters), /must match the current Git commit/);
  } finally {
    adapters.compileOpenSpec = async (job) => ({ ...await compile(job), materializedRevision });
    for (const key of ['GIT_DIR', 'GIT_WORK_TREE']) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  }

  writeFileSync(join(checkout, paths[0]), readFileSync(join(checkout, paths[0]), 'utf8') + '\nUncommitted edit\n');
  await assert.rejects(runEvidenceGatedPipeline(request, adapters), /Materialized OpenSpec revision lacks compiled artifact/);
});


test('approved model drafts reach an isolated worker through the Git materializer', async () => {
  const { checkout, paths, specialists } = fixture();
  const worktreeRoot = mkdtempSync(join(suiteRoot, 'openspec-worker-test-'));
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' }).trim();
  let directory: string | undefined;
  try {
    const [proposal, design, spec, tasks] = paths.map((path) => readFileSync(join(checkout, path), 'utf8'));
    rmSync(join(checkout, 'openspec'), { recursive: true });
    git('init', '-q');
    git('add', '.');
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', 'Research base');
    const sourceRevision = git('rev-parse', 'HEAD');
    const request = { ...input(checkout, specialists), sourceRevision };
    const adapters = configured(checkout, paths, []);
    const artifactsRoot = `openspec/changes/${request.changeId}`;
    const checklist = tasks.replace('[implement]', `[${request.changeId}]`);
    adapters.compileOpenSpec = createModelOpenSpecCompiler({
      plan: createModelOpenSpecPlanner(async () => ({
        launcher: 'approved:fixture', sessionId: 'architect-fixture',
        output: JSON.stringify({ changes: [{
          changeId: request.changeId, title: 'Implement bounded slice', dependsOn: [], ownedPaths: ['src/app.ts'],
          proposal, design, spec, tasks: checklist,
        }] }),
      })),
      async approve({ assignment }) {
        return new Map([[request.changeId, { assignment, execution: {
          provider: 'opencode-deepseek', classification: 'bounded', worktree: 'fixture',
          branch: 'swarm/fixture', port: 4100, acceptance: [{ command: 'node', args: ['--test'] }],
        } }]]);
      },
      materialize: materializeLocalOpenSpec,
    });
    adapters.scheduler.createWorktree = async (_node, base, prerequisites) => {
      const created = createDetachedDevelopmentWorktree(checkout, worktreeRoot, base!, prerequisites);
      directory = created.directory;
      assert.equal(readFileSync(join(directory, artifactsRoot, 'tasks.md'), 'utf8'), checklist);
      assert.equal(created.sourceDigest, git('rev-parse', 'HEAD'));
      return created;
    };
    const result = await runEvidenceGatedPipeline(request, adapters);
    assert.equal(result.status, 'complete');
    assert.ok(directory);
    assert.equal(result.contract.frozenBaseRevision, git('rev-parse', 'HEAD'));
    assert.equal(git('rev-parse', 'HEAD^'), sourceRevision);
    assert.match(git('log', '-1', '--format=%B'), /Architect-Session: architect-fixture/);
  } finally {
    if (directory) git('worktree', 'remove', directory);
    rmSync(worktreeRoot, { recursive: true, force: true });
    rmSync(checkout, { recursive: true, force: true });
  }
});


test('model delivery verification records both reviewer sessions and blocks a negative verdict', async () => {
  const { checkout, paths, specialists } = fixture();
  try {
    const adapters = configured(checkout, paths, []);
    adapters.scheduler.prepareAcceptance = (node) => adapters.scheduler.sourceDigest(node);
    let block = false;
    let malformed = false;
    adapters.verify = createModelDeliveryVerification({
      families: ['codex', 'claude'],
      async provider(family, request) {
        const { executions, evidence } = JSON.parse(request.split('\n').at(-1)!);
        assert.equal(executions[0].status, 'integrated');
        assert.equal(executions[0].launcher, undefined);
        assert.ok(executions[0].acceptance[0].sourceDigest);
        assert.equal(executions[0].acceptance[0].sourceDigest, executions[0].sourceDigestAfter);
        assert.equal(evidence['src/app.ts'], 'export {};');
        const blockers = block && family === 'claude' ? ['Missing behavior'] : [];
        return {
          launcher: malformed ? 'approved:' : `approved:${family}`, sessionId: `session-${family}`,
          output: (family === 'claude' ? '```\n' : '```json\n') + JSON.stringify({ passed: !blockers.length, blockers }) + '\n```',
        };
      },
      async evidence() { return { 'src/app.ts': 'export {};' }; },
    });
    const result = await runEvidenceGatedPipeline(input(checkout, specialists), adapters);
    assert.equal(result.executions[0].acceptanceSourceDigest, result.executions[0].sourceDigestAfter);
    assert.deepEqual(result.verificationReceipts.map(({ sessionId }) => sessionId), ['session-codex', 'session-claude']);
    malformed = true;
    await assert.rejects(runEvidenceGatedPipeline(input(checkout, specialists), adapters), /requires an approved .* session/);
    malformed = false;
    block = true;
    await assert.rejects(runEvidenceGatedPipeline(input(checkout, specialists), adapters), /Missing behavior/);
  } finally {
    rmSync(checkout, { recursive: true, force: true });
  }
});

test('reuse from the second independent change can seed a same-run supplemental change', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  try {
    const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' }).trim();
    git('init', '-q');
    git('add', '.');
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', 'Fixture base');
    const request = { ...input(checkout, specialists), sourceRevision: git('rev-parse', 'HEAD') };
    const { compileOpenSpec, provider } = adapters;
    adapters.compileOpenSpec = async (job) => {
      const primary = await compileOpenSpec(job);
      if (job.changeId === 'supplement') {
        const [improvement] = job.admittedImprovements!;
        for (const artifact of primary.artifacts) {
          if (artifact.kind === 'spec') artifact.content += `\n### Requirement: ${improvement.id} — ${improvement.title}\n#### Scenario: Reuse checked\n`;
          if (artifact.kind === 'tasks') artifact.content += `\n- [ ] [${improvement.tasks[0].id}] Verify reuse (requirements: ${improvement.id} — ${improvement.title}; scenarios: Reuse checked)\n`;
          writeFileSync(join(checkout, artifact.path), artifact.content);
        }
        return primary;
      }
      const { schemaVersion: _, receiptDigest: __, ...authority } = job.assignment;
      const assignment = issueArchitectAssignment({ ...authority, changeId: 'second' }, { digest: authority.authoritySourceDigest });
      const artifacts = primary.artifacts.map((artifact) => {
        const path = `second-${artifact.path.replaceAll('/', '-')}`;
        const content = artifact.kind === 'tasks' ? artifact.content.replace('[implement]', '[second]') : artifact.content;
        writeFileSync(join(checkout, path), content);
        return { ...artifact, path, content };
      });
      return { ...primary, additionalChanges: [{ assignment, artifacts, nodes: [{
        ...primary.nodes[0], id: 'second', branch: 'swarm/second', worktree: 'second', port: 4200, ownedPaths: ['src/second.ts'],
      }] }] };
    };
    adapters.scheduler.changedFiles = async (node) => node.ownedPaths;
    const integrate = adapters.scheduler.integrate;
    adapters.scheduler.integrate = async (...args) => ({ ...await integrate(...args), integratedRevision: request.sourceRevision });
    adapters.scheduler.readAcceptedReuseEvidence = async (node, receipt) => {
      const excerpts: Record<string, string> = {};
      if (node.id === 'second') excerpts['src/second.ts'] = 'export const helper = true;';
      return { sourceDigest: receipt.sourceDigestAfter!, excerpts };
    };
    let captured = '';
    adapters.captureReuseProposal = async ({ evidence }) => {
      assert.ok(calls.includes('integrate:second'));
      [captured] = evidence;
      return 'openspec/changes/shared-helper/proposal.md';
    };
    adapters.provider = async (family, prompt) => {
      if (!prompt.startsWith('Review the OpenSpec evidence')) return provider(family, prompt);
      const { evidence } = JSON.parse(prompt.split('\n').at(-1)!);
      const citation = Object.keys(evidence).find((key) => key.endsWith(':src/second.ts'));
      return { launcher: 'approved:fixture', sessionId: 'reuse', output: JSON.stringify(citation ? [{
        destination: 'theme.tools', title: 'Share helper', problem: 'Duplicate helper', benefit: 'One implementation',
        scope: 'Local reuse verification', priority: 'high', dependencies: [], acceptance: 'Both callers pass', evidence: [citation],
      }] : []) };
    };
    adapters.refreshImprovements = async (context) => {
      const finding = context.reuseExtractions.flatMap(({ findings }) => findings).find(({ evidence }) => evidence.includes(captured));
      assert.ok(finding);
      assert.equal(finding.destination, 'theme.tools');
      return {
        next: { ...request, changeId: 'supplement' },
        policy: { confidenceFloor: 0.8, valueFloor: 0.5, maxCost: 1, maxWip: 1 },
        candidates: context.round === 1 ? [{
          id: 'reuse-second', title: 'Verify reuse', summary: 'Check the shared helper', evidence: 1, expectedValue: 1,
          novelty: 1, reversibility: 1, verifiability: 1, cost: 0.1, risk: 0, evidenceIds: [captured],
          authority: { decision: 'allowed', evidenceIds: ['host'] }, verification: { method: 'Run checks', objective: true },
          conflictsWith: [], affectedPaths: ['src/app.ts'], packages: [], acceptanceCriteria: ['Checks pass'],
        }] : [],
        refresh: { evidenceIds: [captured], coverageIds: ['reuse'], refreshedAt: new Date().toISOString() },
      };
    };
    const result = await runEvidenceGatedPipeline({ ...request, providerSlotLimits: { gemini: 0 } }, adapters);
    assert.ok(!calls.includes('provider:gemini'), 'supplement must retain the original slot ceiling');
    assert.equal(result.status, 'complete');
    assert.deepEqual(result.contracts.map(({ changeId }) => changeId), ['governed-change', 'second', 'supplement']);
    assert.match(result.contracts[2].nodes[0].workerPrompt ?? '', /Verify reuse/);
    assert.ok(result.improvementWaves?.[0].stateDigest);
    assert.equal(result.improvementWaves?.[0].phase.rankedCandidates[0].id, 'reuse-second');
    assert.equal(result.improvementWaves?.at(-1)?.stateDigest, undefined);

    calls.length = 0;
    captured = '';
    const launch = adapters.scheduler.launch;
    adapters.scheduler.launch = async (family, node, ...args) => {
      const receipt = await launch(family, node, ...args);
      return node.id === 'implement' ? { ...receipt, exitCode: 1 } : receipt;
    };
    adapters.refreshImprovements = async () => { throw new Error('Failed wave must not admit supplemental changes'); };
    await assert.rejects(runEvidenceGatedPipeline(request, adapters), (error) => {
      assert.ok(error instanceof SwarmIntegrationError);
      assert.match(error.message, /implement:failed/);
      assert.equal(error.executions.find(({ nodeId }) => nodeId === 'implement')?.launcher?.exitCode, 1);
      assert.equal(error.executions.find(({ nodeId }) => nodeId === 'second')?.status, 'integrated');
      assert.ok(error.reuseExtractions.some(({ findings }) => findings.some(({ evidence }) => evidence.includes(captured))));
      return true;
    });
    assert.match(captured, /:src\/second\.ts$/);
    assert.ok(!calls.includes('verify:adversarial'));
  } finally {
    rmSync(checkout, { recursive: true, force: true });
  }
});


test('local host composition preserves the approved launcher and additional provider boundaries', async () => {
  const { checkout, paths, specialists } = fixture();
  try {
    const fixtureAdapters = configured(checkout, paths, []);
    const adapters = createLocalPipelineAdapters(input(checkout, specialists), {
      skillsRoot: checkout, worktreeRoot: checkout, codexExecutable: '/unused',
      claudeSubscriptionLauncher: '/unused', reviewers: ['claude', 'codex'],
      assignArchitect: fixtureAdapters.assignArchitect,
      async approveChanges() { throw new Error('Unexpected approval'); },
      disclosure: { approvePath: () => false },
      process: {
        launchers: {}, allowedAcceptanceExecutables: [],
        resolveSecretReference() { throw new Error('Unexpected secret lookup'); },
        async sourceDigest() { throw new Error('Unexpected source inspection'); },
        async integrate() { throw new Error('Unexpected integration'); },
        async preserveForRecovery() {},
      },
    });
    const draft = await fixtureAdapters.compileOpenSpec({} as never);
    assert.deepEqual(await adapters.scheduler.preflight('opencode-deepseek', draft.nodes[0]), {
      ok: false, reason: 'No approved launcher for opencode-deepseek',
    });
    assert.throws(() => adapters.provider('gemini', 'fixture'), /No approved local deliberation rail/);
  } finally {
    rmSync(checkout, { recursive: true, force: true });
  }
});

for (const reason of ['aggregate', 'receipt', 'blockers', 'launcher', 'digest', 'session']) {
  test(`verification rejects inconsistent ${reason} evidence before refresh`, async () => {
    const { checkout, paths, specialists } = fixture();
    const adapters = configured(checkout, paths, []);
    const { verify } = adapters;
    adapters.verify = async (request) => {
      const verdict = await verify(request);
      const first = verdict.receipts[0];
      if (reason === 'aggregate') Object.assign(verdict, { passed: 'false' });
      if (reason === 'receipt') Object.assign(first, { passed: 1 });
      if (reason === 'blockers') verdict.blockers = ['Incomplete delivery'];
      if (reason === 'launcher') first.launcher = 'approved: ';
      if (reason === 'digest') Object.assign(first, { inputDigest: [first.inputDigest] });
      if (reason === 'session') first.sessionId = ' ';
      return verdict;
    };
    adapters.refreshImprovements = async () => { throw new Error('Unexpected improvement refresh'); };
    await assert.rejects(runEvidenceGatedPipeline(input(checkout, specialists), adapters),
      /Adversarial verification failed closed|Invalid cross-family verification receipt/);
  });
}

test('verification cannot rewrite execution history or previously accepted verdicts', async () => {
  const { checkout, paths, specialists } = fixture();
  const adapters = configured(checkout, paths, []);
  const { verify } = adapters;
  let retained: Awaited<ReturnType<typeof verify>> | undefined;
  adapters.verify = async (request) => {
    retained = await verify(request);
    request.executions[0].changedFiles.length = 0;
    return retained;
  };
  const result = await runEvidenceGatedPipeline(input(checkout, specialists), adapters);
  assert.ok(retained);
  retained.receipts[0].passed = false;
  assert.deepEqual(result.executions[0].changedFiles, ['src/app.ts']);
  assert.equal(result.verificationReceipts[0].passed, true);
});

for (const planning of [true, false]) {
  test(`reject invalid ${planning ? 'topic planning' : 'prompt synthesis'} identities before parsing`, async () => {
    const { checkout, paths, specialists } = fixture();
    const calls: string[] = [];
    const adapters = configured(checkout, paths, calls);
    const request = input(checkout, specialists);
    if (planning) delete request.researchRequests;
    for (const identity of [{ launcher: 'approved:' }, { launcher: 'approved:a b' }, { launcher: 'approved:test', sessionId: ' ' }]) {
      adapters.provider = async () => ({ ...identity, output: 'invalid JSON' });
      await assert.rejects(runEvidenceGatedPipeline(request, adapters), planning ? /Unapproved topic planning/ : /Unapproved prompt synthesis/);
    }
    assert.ok(!calls.some((call) => /^(assign|compile|launch):/.test(call)));
  });
}

test('reject malformed reuse launcher before proposal capture', async () => {
  const { checkout, paths, specialists } = fixture();
  const adapters = configured(checkout, paths, []);
  const provider = adapters.provider;
  adapters.captureReuseProposal = async () => assert.fail('unexpected capture');
  adapters.provider = (family, request) => request.startsWith('Review the OpenSpec evidence')
    ? Promise.resolve({ launcher: 'approved:', sessionId: 'review', output: '[]' })
    : provider(family, request);
  await assert.rejects(runEvidenceGatedPipeline(input(checkout, specialists), adapters), /Unapproved reuse review launcher/);
});

function reviewFixture() {
  const { checkout, paths, specialists } = fixture();
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout,
    '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', ...args], { encoding: 'utf8' }).trim();
  git('init', '-q', '--object-format=sha1');
  git('add', '.');
  git('commit', '-qm', 'Review base');
  const request = { ...input(checkout, specialists), sourceRevision: git('rev-parse', 'HEAD') };
  const adapters = configured(checkout, paths, []);
  adapters.scheduler.integrate = async (_, sourceDigest) => ({ sourceDigest, integratedRevision: request.sourceRevision });
  adapters.refreshImprovements = async ({ round }) => ({
    next: { ...request, sourceRevision: git('rev-parse', 'HEAD') },
    candidates: [], policy: { confidenceFloor: 0.8, valueFloor: 0.5, maxCost: 1, maxWip: 1 },
    refresh: { evidenceIds: ['stable'], coverageIds: ['review'], refreshedAt: new Date(1_800_000_000_000 + round * 1000).toISOString() },
  });
  return { request, adapters, git };
}

test('no-winner reviews verify checkout, authority and exact source revision', async () => {
  const { request, adapters } = reviewFixture();
  const refresh = adapters.refreshImprovements!;
  for (const [override, expected] of [
    [{ checkout: suiteRoot }, /original repository/],
    [{ trustedAuthoritySourceDigest: 'f'.repeat(64) }, /original repository/],
    [{ sourceRevision: 'f'.repeat(40) }, /current integrated Git revision/],
  ] as const) {
    adapters.refreshImprovements = async context => {
      const result = await refresh(context);
      return { ...result, next: { ...result.next, ...override } };
    };
    await assert.rejects(runEvidenceGatedPipeline(request, adapters), expected);
  }
  adapters.refreshImprovements = async context => {
    const result = await refresh(context);
    return { ...result, refresh: { ...result.refresh, sourceRevision: 'e'.repeat(40) } };
  };
  await assert.rejects(runEvidenceGatedPipeline(request, adapters), /refresh revision does not match/);
});

test('no-winner reviews require direct integrated commits in the original Git history', async () => {
  const { request, adapters, git } = reviewFixture();
  git('tag', '-a', 'proof', '-m', 'Not a direct commit');
  const unrelated = git('commit-tree', 'HEAD^{tree}', '-m', 'Unrelated history');
  const replacement = git('commit-tree', 'HEAD^{tree}', '-p', unrelated, '-m', 'Alternate parent');
  git('replace', request.sourceRevision, replacement);
  assert.equal(git('merge-base', '--is-ancestor', unrelated, 'HEAD'), '');
  for (const integratedRevision of [undefined, git('rev-parse', 'refs/tags/proof'), unrelated]) {
    adapters.scheduler.integrate = async (_, sourceDigest) => ({ sourceDigest, integratedRevision });
    await assert.rejects(runEvidenceGatedPipeline(request, adapters), /exact Git integration receipt|does not contain integration/);
  }
});

test('a new Git commit resets the two-review requirement even with identical evidence labels', async () => {
  const { request, adapters, git } = reviewFixture();
  const refresh = adapters.refreshImprovements!;
  adapters.refreshImprovements = async context => {
    if (context.round === 2) git('commit', '--allow-empty', '-qm', 'Concurrent change');
    return refresh(context);
  };
  const result = await runEvidenceGatedPipeline(request, adapters);
  const head = git('rev-parse', 'HEAD');
  assert.notEqual(head, request.sourceRevision);
  assert.deepEqual(result.improvementWaves?.map(wave => wave.phase.sourceRevision), [request.sourceRevision, head, head]);
});

async function localWorkerFixture() {
  const { checkout, paths, specialists } = fixture();
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' }).trim();
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', 'fixture');
  const base = git('rev-parse', 'HEAD');
  const configuredAdapters = configured(checkout, paths, []);
  const { nodes: [node] } = await configuredAdapters.compileOpenSpec({} as never);
  const root = mkdtempSync(join(suiteRoot, 'worker-root-'));
  const observed: string[] = [];
  const scheduler = (worktreeRoot: string) => createLocalPipelineAdapters(input(checkout, specialists), {
    skillsRoot: checkout, worktreeRoot, codexExecutable: '/unused',
    claudeSubscriptionLauncher: '/unused', reviewers: ['claude', 'codex'],
    assignArchitect: configuredAdapters.assignArchitect,
    async approveChanges() { throw new Error('Unexpected approval'); },
    disclosure: { approvePath: () => false },
    process: {
      launchers: {}, allowedAcceptanceExecutables: [],
      resolveSecretReference() { throw new Error('Unexpected secret lookup'); },
      async sourceDigest(_node, directory) { observed.push(directory); return base; },
    },
  }).scheduler;
  return { root, checkout, scheduler, base, node, observed };
}

test('local worker root rejects blank, absent and non-directory configuration', async () => {
  const { root, checkout, scheduler } = await localWorkerFixture();
  const file = join(checkout, 'AGENTS.md');
  assert.throws(() => scheduler(''), /nonblank/);
  assert.throws(() => scheduler('   '), /nonblank/);
  assert.throws(() => scheduler(join(root, 'missing')), /does not exist/);
  assert.throws(() => scheduler(file), /not a directory/);
  assert.throws(() => scheduler(join(file, 'nested')), /not a directory/);
});

test('local worker root rejects a replacement directory before allocating a lease', async () => {
  const { renameSync, readdirSync } = await import('node:fs');
  const { root, scheduler, node, base } = await localWorkerFixture();
  const adapter = scheduler(root);
  renameSync(root, root + '-original');
  mkdirSync(root);
  await assert.rejects(adapter.createWorktree(node, base), /Worktree root changed/);
  assert.deepEqual(readdirSync(root), []);
});

test('local worker root accepts aliases and rejects redirection before callbacks', async () => {
  const { realpathSync, renameSync, symlinkSync, unlinkSync } = await import('node:fs');
  const { root, scheduler, node, base, observed } = await localWorkerFixture();
  const alias = root + '-alias';
  symlinkSync(root, alias, 'dir');
  const adapter = scheduler(alias);
  unlinkSync(alias);
  await assert.rejects(adapter.createWorktree(node), /frozen base/);
  assert.equal((await adapter.createWorktree(node, base)).sourceDigest, base);
  assert.equal(await adapter.sourceDigest(node), base);
  const original = root + '-original';
  renameSync(root, original);
  symlinkSync(original, root, 'dir');
  await assert.rejects(adapter.sourceDigest(node), /Worktree root changed/);
  assert.equal(observed.length, 1);
  unlinkSync(root);
  renameSync(original, root);
  assert.equal(await adapter.sourceDigest(node), base);
  assert.equal(observed[0], observed[1]);
  assert.ok(observed[0].startsWith(realpathSync(root) + '/'));
});

test('local worker root validation runs under the capacity lock and releases it on failure', async () => {
  const { existsSync, readdirSync } = await import('node:fs');
  const { root, checkout, base } = await localWorkerFixture();
  const lock = join(checkout, '.git', 'agent-worktree-allocation.lock');
  assert.throws(() => createDetachedDevelopmentWorktree(checkout, () => {
    assert.equal(existsSync(lock), true);
    throw new Error('Rejected at allocation');
  }, base), { message: 'Rejected at allocation' });
  assert.equal(existsSync(lock), false);
  assert.deepEqual(readdirSync(root), []);
  assert.throws(() => createDetachedDevelopmentWorktree(checkout, '', base), /nonblank/);
});

test('local worker root receives original files even with Git replacement metadata', async () => {
  const { root, checkout, base } = await localWorkerFixture();
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' }).trim();
  const original = readFileSync(join(checkout, 'AGENTS.md'), 'utf8');
  writeFileSync(join(checkout, 'AGENTS.md'), 'different fixture content');
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qam', 'replacement fixture');
  git('replace', base, 'HEAD');
  assert.equal(git('show', base + ':AGENTS.md'), 'different fixture content');
  const created = createDetachedDevelopmentWorktree(checkout, root, base);
  assert.equal(readFileSync(join(created.directory, 'AGENTS.md'), 'utf8'), original);
});

test('conference slot ceilings bind roster defaults and explicit capabilities before any calls', async () => {
  const { checkout, paths, specialists } = fixture();
  const providerCapabilities = specialists.map(({ family }) => ({ family, available: true, slots: 3, evidence: 'approved' }));
  for (const override of [
    { providerSlotLimits: { codex: 0 } },
    { providerCapabilities, providerSlotLimits: { codex: 0 } },
    { providerCapabilities, providerSlotLimits: { claude: -1 } },
    { providerCapabilities, providerCapabilitySnapshot: { codex: { available: false } } },
    { specialists: [...specialists, { ...specialists[0] }] },
  ]) {
    const calls: string[] = [];
    await assert.rejects(runEvidenceGatedPipeline({
      ...input(checkout, specialists), ...override,
    }, configured(checkout, paths, calls)), /Codex|slot limit|duplicate specialist/i);
    assert.deepEqual(calls, []);
  }
});

test('explicit conference capacity cannot override disabled families or tighter host concurrency', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  const adapters = configured(checkout, paths, calls);
  const invoke = adapters.provider;
  let active = 0;
  let peak = 0;
  adapters.provider = async (family, request) => {
    if (family !== 'codex') return invoke(family, request);
    peak = Math.max(peak, ++active);
    try {
      await new Promise(resolve => setImmediate(resolve));
      return await invoke(family, request);
    } finally {
      active--;
    }
  };
  const result = await runEvidenceGatedPipeline({
    ...input(checkout, specialists),
    providerCapabilities: specialists.map(({ family }) => ({ family, available: true, slots: 3, evidence: 'approved' })),
    providerSlotLimits: { codex: 1 },
    providerCapabilitySnapshot: { codex: { available: true }, claude: { available: true }, gemini: { available: false } },
  }, adapters);
  assert.equal(result.conferenceExecution.mode, 'two-agent');
  assert.equal(peak, 1);
  assert.ok(!calls.includes('provider:gemini'));
});

test('a disabled architect cannot satisfy high-risk coverage before provider dispatch', async () => {
  const { checkout, paths, specialists } = fixture();
  specialists[1].architectEligible = true;
  const calls: string[] = [];
  await assert.rejects(runEvidenceGatedPipeline({
    ...input(checkout, specialists), prompt: 'Review product architecture',
    providerSlotLimits: { claude: 0 },
  }, configured(checkout, paths, calls)), /second eligible architect/);
  assert.deepEqual(calls, []);
});

test('eligible reviewers receive both high-risk assignments when two families share three roles', async () => {
  const { checkout, paths, specialists } = fixture();
  const calls: string[] = [];
  specialists.push({ id: 'codex-architect', family: 'codex', expertise: ['architecture'], architectEligible: true });
  const adapters = configured(checkout, paths, calls);
  const assign = adapters.assignArchitect;
  adapters.assignArchitect = async request => {
    assert.equal(request.roster.secondArchitect, true);
    assert.equal(request.roster.diversity.families, 2);
    assert.deepEqual(request.roster.participants.map(person => person.id).sort(), ['claude-architect', 'codex-architect']);
    return assign(request);
  };
  const result = await runEvidenceGatedPipeline({
    ...input(checkout, specialists), prompt: 'Review product architecture', providerSlotLimits: { gemini: 0 },
  }, adapters);
  assert.equal(result.conferenceExecution.mode, 'two-agent');
  assert.ok(calls.includes('critique:codex-architect'));
  assert.ok(calls.includes('critique:claude-architect'));
  assert.ok(!calls.includes('provider:gemini'));
});

test('two eligible names on one provider cannot satisfy two assignments in a single-agent plan', async () => {
  const { checkout, paths } = fixture();
  const specialists: Specialist[] = ['first', 'second'].map(id =>
    ({ id, family: 'codex', expertise: ['architecture'], architectEligible: true }));
  const calls: string[] = [];
  await assert.rejects(runEvidenceGatedPipeline({
    ...input(checkout, specialists), prompt: 'Review architecture',
  }, configured(checkout, paths, calls)), /second eligible architect assignment/);
  assert.deepEqual(calls, []);
});

test('foreign review base cannot certify completion', async () => {
  const { request, adapters } = reviewFixture();
  const other = join(suiteRoot, 'foreign-review');
  execFileSync('git', ['clone', '-q', request.checkout, other]);
  execFileSync('git', ['-C', other, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '--allow-empty', '-qm', 'Other']);
  const foreign = execFileSync('git', ['-C', other, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  assert.notEqual(foreign, request.sourceRevision);
  const refresh = adapters.refreshImprovements!;
  adapters.refreshImprovements = async context => {
    const result = await refresh(context);
    return { ...result, next: { ...result.next, sourceRevision: foreign } };
  };
  const before = { ...process.env };
  try {
    Object.assign(process.env, { GIT_DIR: join(other, '.git'), GIT_WORK_TREE: other });
    await assert.rejects(runEvidenceGatedPipeline(request, adapters), /current integrated Git revision/);
  } finally {
    for (const key of ['GIT_DIR', 'GIT_WORK_TREE']) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  }
});

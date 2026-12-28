#!/usr/bin/env -S node --experimental-strip-types

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { isCliEntrypoint } from './cli-entrypoint.ts';

import { evaluateSaturation, inventoryRepository, invokeIndependentBriefs, planConferenceCapabilities, type ModelFamily } from './evidence-gated-deliberation.ts';
import { compileMcpCatalogScope } from './mcp-catalog-scope.ts';
import { hydratePrompt } from './prompt-hydrator.ts';
import { applyScopedLearning, createLearningStore, type LearningCandidate } from './scoped-learning-router.ts';
import { validateSchemaInstance } from './validate-schema-instance.ts';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const scenarioPath = 'fixtures/prompt-hydration/operational-contract/scenarios.json';
const catalogPath = 'fixtures/mcp-catalog/one-sentence.json';
const learningPath = 'fixtures/prompt-hydration/operational-contract/scoped-learning.json';
const evaluatedAt = '2026-11-25T07:00:00.000Z';

const readJson = (path: string): Record<string, unknown> => JSON.parse(readFileSync(join(root, path), 'utf8'));

function fixture<T>(path: string) {
  const bytes = readFileSync(join(root, path));
  return {
    input: JSON.parse(bytes.toString('utf8')) as T,
    digest: { path, sha256: createHash('sha256').update(bytes).digest('hex') },
  };
}

async function hydrateFixture(prompt: string) {
  const checkout = mkdtempSync(join(tmpdir(), 'operational-evaluation-'));
  try {
    mkdirSync(join(checkout, 'src'));
    mkdirSync(join(checkout, 'openspec'));
    writeFileSync(join(checkout, 'AGENTS.md'), 'Hydrate before execution.\n');
    writeFileSync(join(checkout, 'package.json'), '{"dependencies":{}}\n');
    const saturation = evaluateSaturation(inventoryRepository(checkout), [], ['repository-instructions']);
    return { saturation, hydration: await hydratePrompt({ prompt, checkout, now: evaluatedAt }) };
  } finally {
    rmSync(checkout, { recursive: true, force: true });
  }
}

interface ScenarioFixture {
  scenarios: {
    narrowFix: { prompt: string; expectedStage: string; requiredReviewSections: string[] };
    scopedCorrection: { prompt: string; expectedScope: string; forbiddenScopes: string[] };
  };
}

export async function evaluateOperationalScenarios() {
  const scenario = fixture<ScenarioFixture>(scenarioPath);
  const catalogInput = fixture<{ prompt: string; requiredCapabilities: string[]; requiredOperationalQualities: string[] }>(catalogPath);
  const learning = fixture<{ sourceRevision: string; recordedAt: string; candidates: Array<Omit<LearningCandidate, 'sourceRevision'>> }>(learningPath);
  const { scenarios } = scenario.input;
  const catalogFixture = catalogInput.input;
  const learningFixture = learning.input;
  const catalogSchema = readJson('schemas/mcp-catalog-scope.schema.json');

  const catalog = compileMcpCatalogScope(catalogFixture.prompt, ['ev-explicit']);
  assert.deepEqual(validateSchemaInstance(catalogSchema, catalog), []);
  assert.deepEqual(catalog.capabilities, catalogFixture.requiredCapabilities);
  assert.deepEqual(catalog.operationalQualities, catalogFixture.requiredOperationalQualities);
  assert.deepEqual(catalog.requirements.map(row => row.capability), catalog.capabilities);
  assert.equal(catalog.records.length, 1);
  assert.deepEqual(catalog.records[0].scopeRequirementIds, catalog.requirements.map(row => row.requirementId));
  assert.equal(catalog.records[0].status, 'selection-pending');

  const { saturation, hydration: narrow } = await hydrateFixture(scenarios.narrowFix.prompt);
  const capabilityPlan = planConferenceCapabilities(
    [{ family: 'codex', available: true, slots: 1, evidence: 'fixture:codex-subscription-capability' }],
    [{ id: 'codex-only', family: 'codex', expertise: ['product', 'architecture'], architectEligible: true }],
  );
  const calls: ModelFamily[] = [];
  const conference = await invokeIndependentBriefs(
    saturation,
    { fixture: 'single-provider' },
    async (family) => {
      calls.push(family);
      return { launcher: 'approved:controlled-codex-subscription-fixture', output: JSON.stringify({ family, summary: 'Sequential product and architecture passes', recommendations: [], risks: [], decisions: [] }) };
    },
    evaluatedAt,
    capabilityPlan,
  );
  assert.deepEqual(calls, ['codex']);
  assert.equal(conference.execution.mode, 'sequential-single-agent');
  assert.equal(conference.execution.independent, false);

  assert.equal(narrow.stage, scenarios.narrowFix.expectedStage);
  assert.equal(narrow.route, 'focused-change');
  assert.deepEqual(narrow.researchReceipts, []);
  assert.equal(narrow.domainInventory.mcpCatalog.applicability, 'not-applicable');
  assert.ok(narrow.focusedPlan);
  assert.deepEqual(Object.keys(narrow.focusedPlan).sort(), [...scenarios.narrowFix.requiredReviewSections].sort());
  for (const section of Object.values(narrow.focusedPlan)) assert.ok(section.evidenceIds.length > 0);
  assert.ok(narrow.focusedPlan.regressionEvidence.checks.length > 0);
  assert.equal(narrow.focusedPlan.improvementReview.required, true);
  const narrowCoverage = new Map(narrow.coverageMatrix.map((row) => [row.dimension, row]));
  for (const dimension of ['migrations', 'operations', 'cost'] as const) assert.equal(narrowCoverage.get(dimension)?.applicability, 'inapplicable');

  const { hydration: correctionHydration } = await hydrateFixture(scenarios.scopedCorrection.prompt);
  assert.equal(correctionHydration.correction?.scope, scenarios.scopedCorrection.expectedScope);
  assert.deepEqual(correctionHydration.correction?.excludedScopes, scenarios.scopedCorrection.forbiddenScopes);
  const candidates: LearningCandidate[] = learningFixture.candidates.map(candidate => ({
    ...candidate, sourceRevision: learningFixture.sourceRevision,
  }));
  const targets = candidates.filter(candidate => candidate.key === 'catalog-taxonomy' && candidate.scope === 'project');
  assert.equal(targets.length, 1);
  const target = targets[0];
  let store = createLearningStore();
  for (const candidate of candidates) store = applyScopedLearning(store, candidate, { recordedAt: learningFixture.recordedAt }).store;
  const priorRecords = structuredClone(store.records);
  const value = 'Retain the existing catalog taxonomy.';
  const corrected = applyScopedLearning(store, {
    ...target, value, provenanceIds: ['EVIDENCE:SCOPED-CORRECTION'],
  }, { recordedAt: learningFixture.recordedAt, expectedRevision: 1 });
  assert.equal(corrected.record.key, target.key);
  assert.equal(corrected.record.scope, 'project');
  assert.equal(corrected.record.projectId, target.projectId);
  assert.equal(corrected.record.value, value);
  assert.equal(corrected.record.revision, 2);
  assert.equal(corrected.record.priorRevision, 1);
  assert.deepEqual(corrected.store.records, [...priorRecords, corrected.record]);

  const report = {
    schemaVersion: 1,
    evaluationId: 'operational-prompt-hydration-task-10.1',
    changeId: 'operational-prompt-hydration-workflow',
    evaluatedAt,
    execution: {
      mode: 'controlled-deterministic', runtimeRevision: 'unintegrated-agent-skills-working-tree', networkUsed: false, liveProvidersUsed: false,
      fixtureDigests: [scenario.digest, catalogInput.digest, learning.digest],
    },
    results: [
      {
        scenarioId: 'one-sentence-mcp-catalog', requirementIds: ['prompt-hydration-workflow.openspec-coverage', 'mcp-catalog.complete-domain-inventory'], status: 'PASS',
        assertions: [
          { id: 'catalog-schema-valid', status: 'PASS', observed: `Compiled scope is schema-valid with ${catalog.capabilities.length} required capabilities and ${catalog.operationalQualities.length} operational qualities.` },
          { id: 'catalog-selection-honest', status: 'PASS', observed: 'Inventory remains selection-pending and does not claim an MCP is connected or executable.' },
        ],
        proportionality: { status: 'PASS', basis: 'One sentence expands only the applicable catalog domain and one selection-pending inventory record, not fabricated per-provider execution.' },
        provenance: { strength: 'controlled', runtime: 'compileMcpCatalogScope', fixtures: [catalogPath], providerFamilies: [], independent: false },
      },
      {
        scenarioId: 'single-provider-fallback', requirementIds: ['prompt-hydration-workflow.adaptive-conference', 'multi-model-convergence.frontier-fallback'], status: 'PASS',
        assertions: [
          { id: 'single-provider-call', status: 'PASS', observed: 'Exactly one controlled Codex-family invocation occurred.' },
          { id: 'independence-not-fabricated', status: 'PASS', observed: 'Execution mode is sequential-single-agent and independent is false.' },
        ],
        proportionality: { status: 'PASS', basis: 'Unavailable model families are not invoked; complementary responsibilities are sequenced through the sole declared capability.' },
        provenance: { strength: 'controlled', runtime: 'planConferenceCapabilities + invokeIndependentBriefs', fixtures: ['inline single-provider capability fixture'], providerFamilies: ['codex'], independent: false },
      },
      {
        scenarioId: 'narrow-bug-fix', requirementIds: ['prompt-hydration-workflow.first-stage', 'prompt-hydration-workflow.sparse-coverage'], status: 'PASS',
        assertions: [
          { id: 'focused-plan-complete', status: 'PASS', observed: 'Prompt Hydration emits context, impact, regression evidence, and improvement review before focused execution.' },
          { id: 'irrelevant-expansion-omitted', status: 'PASS', observed: 'Research and MCP inventory are omitted; migrations, operations, and cost are explicitly inapplicable.' },
        ],
        proportionality: { status: 'PASS', basis: 'The repair stays on focused-change while retaining direct impact and regression coverage.' },
        provenance: { strength: 'controlled', runtime: 'hydratePrompt', fixtures: [scenarioPath], providerFamilies: [], independent: false },
      },
      {
        scenarioId: 'scoped-correction', requirementIds: ['prompt-hydration-workflow.sparse-coverage', 'autonomous-mission-expansion.scoped-learning'], status: 'PASS',
        assertions: [
          { id: 'correction-scope-explicit', status: 'PASS', observed: 'Hydration records project scope and excludes global and other-project scopes.' },
          { id: 'unrelated-learning-preserved', status: 'PASS', observed: 'Only catalog-taxonomy advances to revision 2; unrelated procedure and preference records remain byte-equivalent.' },
        ],
        proportionality: { status: 'PASS', basis: 'The explicit correction updates one project key without promotion to global guidance or mutation of unrelated records.' },
        provenance: { strength: 'controlled', runtime: 'hydratePrompt + applyScopedLearning', fixtures: [scenarioPath, learningPath], providerFamilies: [], independent: false },
      },
    ],
    summary: { status: 'PASS', passed: 4, failed: 0 },
    claimLimits: ['Controlled deterministic evaluation only; no live model-provider independence is claimed.', 'No installed-policy, remote-integration, package-publication, consumer-adoption, or production evidence is claimed.'],
  } as const;
  assert.deepEqual(validateSchemaInstance(readJson('schemas/operational-evaluation-report.schema.json'), report), []);
  return report;
}

// A schema can validate the envelope without establishing what actually ran.
export async function verifyOperationalEvaluation(report: unknown): Promise<void> {
  const errors = validateSchemaInstance(readJson('schemas/operational-evaluation-report.schema.json'), report);
  if (errors.length) throw new Error(`Invalid operational evaluation: ${errors.join('; ')}`);
  if (!isDeepStrictEqual(report, await evaluateOperationalScenarios())) {
    throw new Error('Operational evidence differs from deterministic replay');
  }
}

if (isCliEntrypoint(import.meta)) process.stdout.write(`${JSON.stringify(await evaluateOperationalScenarios(), null, 2)}\n`);

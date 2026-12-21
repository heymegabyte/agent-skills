import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';

import { evaluateSaturation, inventoryRepository, invokeIndependentBriefs, planConferenceCapabilities, type ModelFamily } from '../bin/evidence-gated-deliberation.ts';
import { assumptionsPermitProgress, createRunState, verifyRunState } from '../bin/orchestration-run-state.ts';
import { hydratePrompt, type HydratedPrompt, type HydrationResearchReceiptInput } from '../bin/prompt-hydrator.ts';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

type ContractFixture = {
  scenarios: {
    narrowFix: { prompt: string; expectedStage: string; requiredReviewSections: string[] };
    materialProduct: { prompt: string; requiredCoverageDimensions: string[]; requiredCatalogCapabilities: string[] };
    scopedCorrection: { prompt: string; expectedScope: string; forbiddenScopes: string[] };
  };
};

const fixture = JSON.parse(readFileSync(
  join(import.meta.dirname, '..', 'fixtures', 'prompt-hydration', 'operational-contract', 'scenarios.json'),
  'utf8',
)) as ContractFixture;

function checkout(t: TestContext): string {
  const root = mkdtempSync(join(tmpdir(), 'operational-hydration-red-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'openspec'), { recursive: true });
  mkdirSync(join(root, 'src'), { recursive: true });
  writeFileSync(join(root, 'AGENTS.md'), '# Test instructions\nHydrate before execution.\n');
  writeFileSync(join(root, 'openspec', 'config.yaml'), 'schema: spec-driven\n');
  writeFileSync(join(root, 'src', 'app.ts'), 'export const app = true;\n');
  writeFileSync(join(root, 'package.json'), '{"dependencies":{}}\n');
  return root;
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

function checkEvidence(result: HydratedPrompt) {
  const ids = new Set(result.evidence.map(row => row.id));
  assert.ok(ids.size > 0);
  assert.equal(ids.size, result.evidence.length);
  const outcome = result.intendedOutcome;
  assert.deepEqual(outcome.evidenceProvenance, result.evidence.map(({ id, provenance, status }) => ({
    evidenceId: id, provenance, status,
  })));
  for (const row of [
    ...outcome.usersAndRoles, ...outcome.journeys, ...outcome.acceptanceCriteria, ...outcome.applicabilityDecisions,
    ...result.coverageMatrix, ...result.assumptionLedger, ...result.domainInventory.mcpCatalog.requirements,
    ...(result.correction ? [result.correction] : []),
  ]) {
    assert.ok(row.evidenceIds.length);
    for (const id of row.evidenceIds) assert.ok(ids.has(id), 'unresolved evidence ' + id);
  }
}

const researchFixture = JSON.parse(readFileSync(
  join(import.meta.dirname, '..', 'fixtures', 'prompt-hydration', 'operational-contract', 'research-receipts.json'),
  'utf8',
)) as { current: HydrationResearchReceiptInput[]; stale: HydrationResearchReceiptInput[] };

test('Prompt Hydration is explicitly the first stage with intended-outcome fields', async (t) => {
  const result = await hydratePrompt({ prompt: fixture.scenarios.materialProduct.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.equal(result.stage, 'Prompt Hydration');
  assert.equal(result.stageOrder, 1);
  assert.ok(result.intendedOutcome?.productPurpose);
  assert.ok(result.intendedOutcome?.usersAndRoles?.length);
  assert.ok(result.intendedOutcome?.journeys?.length);
  assert.ok(result.intendedOutcome?.acceptanceCriteria?.length);
  assert.ok(result.intendedOutcome?.applicabilityDecisions?.some((row) => row.status === 'applicable' && row.basis && row.evidenceIds.length));
  assert.ok(result.intendedOutcome?.applicabilityDecisions?.some((row) => row.status === 'inapplicable' && row.basis && row.evidenceIds.length));
  checkEvidence(result);
  assert.equal(result.originalRequest, fixture.scenarios.materialProduct.prompt);

  const schema = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'schemas', 'hydrated-prompt.schema.json'), 'utf8'));
  assert.deepEqual(validateSchemaInstance(schema, result), []);
});

test('task 3.1 outcome hydration stays proportionate for a narrow fix', async (t) => {
  const material = await hydratePrompt({ prompt: fixture.scenarios.materialProduct.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  const narrow = await hydratePrompt({ prompt: fixture.scenarios.narrowFix.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.equal(narrow.stage, 'Prompt Hydration');
  assert.equal(narrow.stageOrder, 1);
  assert.ok(narrow.intendedOutcome?.productPurpose?.includes('focused'));
  assert.ok((narrow.intendedOutcome?.usersAndRoles?.length ?? 0) < (material.intendedOutcome?.usersAndRoles?.length ?? 0));
  assert.ok((narrow.intendedOutcome?.journeys?.length ?? 0) < (material.intendedOutcome?.journeys?.length ?? 0));
  assert.ok(narrow.intendedOutcome?.applicabilityDecisions?.some((row) => row.status === 'inapplicable'));
  const schema = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'schemas', 'hydrated-prompt.schema.json'), 'utf8'));
  assert.deepEqual(validateSchemaInstance(schema, narrow), []);
});

test('material requests emit a sparse applicability matrix with explicit gaps and bases', async (t) => {
  const result = await hydratePrompt({ prompt: fixture.scenarios.materialProduct.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.ok(Array.isArray(result.coverageMatrix));
  const dimensions = new Set<string>(result.coverageMatrix?.map((row) => row.dimension));
  for (const expected of fixture.scenarios.materialProduct.requiredCoverageDimensions) assert.ok(dimensions.has(expected), `missing coverage dimension: ${expected}`);
  assert.equal(result.coverageMatrix?.length, fixture.scenarios.materialProduct.requiredCoverageDimensions.length, 'matrix must remain dimension-sparse rather than Cartesian-expanded');
  assert.equal(dimensions.size, result.coverageMatrix?.length, 'each dimension must have exactly one applicability decision');
  assert.ok(result.coverageMatrix?.every((row) => row.basis.trim() && Array.isArray(row.gaps)));
  assert.ok(result.coverageMatrix?.filter((row) => row.applicability === 'applicable').every((row) => row.gaps.length > 0 && row.evidenceIds.length > 0));
  assert.ok(result.coverageMatrix?.filter((row) => row.applicability === 'inapplicable').every((row) => row.gaps.length === 0 && row.evidenceIds.length > 0));
  assert.ok(result.coverageMatrix?.some((row) => row.applicability === 'inapplicable'), 'fixture must prove sparse rather than Cartesian coverage');
});

test('focused repairs justify omitted coverage without inventing operational or migration work', async (t) => {
  const result = await hydratePrompt({ prompt: fixture.scenarios.narrowFix.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.equal(result.coverageMatrix?.length, fixture.scenarios.materialProduct.requiredCoverageDimensions.length);
  const byDimension = new Map(result.coverageMatrix?.map((row) => [row.dimension, row]));
  for (const dimension of ['migrations', 'operations', 'cost'] as const) {
    assert.equal(byDimension.get(dimension)?.applicability, 'inapplicable');
    assert.ok(byDimension.get(dimension)?.basis);
    assert.deepEqual(byDimension.get(dimension)?.gaps, []);
  }
  assert.equal(byDimension.get('screens-and-components')?.applicability, 'applicable');
  assert.ok(byDimension.get('screens-and-components')?.gaps.length);
  assert.ok(result.coverageMatrix?.filter((row) => row.applicability === 'applicable').every((row) => row.gaps.length > 0));
});

test('assumptions are structured, attributable, reversible, and correction-scoped', async (t) => {
  const result = await hydratePrompt({ prompt: fixture.scenarios.materialProduct.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.ok(result.assumptionLedger?.length);
  for (const row of result.assumptionLedger ?? []) {
    assert.ok(row.assumption && row.basis && row.consequence && row.resolutionState && row.correctionScope);
    assert.ok(row.confidence >= 0 && row.confidence <= 1);
    assert.ok(row.reversibility);
    assert.ok(row.evidenceIds.length);
  }
});

test('confident reversible assumptions permit bounded progress and persist in run state', async (t) => {
  const result = await hydratePrompt({ prompt: fixture.scenarios.narrowFix.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.ok(result.assumptionLedger?.length);
  assert.ok(result.assumptionLedger?.every((row) => row.confidence >= 0.7 && row.reversibility === 'reversible' && row.resolutionState === 'accepted-for-progress' && row.progressAllowed));
  assert.equal(assumptionsPermitProgress(result.assumptionLedger ?? []), true);
  const state = createRunState('run-assumptions', 'change-assumptions', result.assumptionLedger ?? []);
  assert.deepEqual(state.assumptionLedger, result.assumptionLedger);
  assert.doesNotThrow(() => verifyRunState(state));
  const first = result.assumptionLedger[0];
  first.evidenceIds.push('later-edit');
  assert.ok(!state.assumptionLedger[0].evidenceIds.includes('later-edit'));
  const changed = structuredClone(state);
  changed.assumptionLedger[0].basis += ' altered';
  assert.throws(() => verifyRunState(changed), /state digest mismatch/);
  const boundary = { ...state.assumptionLedger[0], confidence: 0.7 };
  assert.equal(assumptionsPermitProgress([boundary]), true);
  const below = { ...boundary, confidence: 0.699 };
  assert.throws(() => assumptionsPermitProgress([below]), /progress disposition is inconsistent/);
  assert.equal(assumptionsPermitProgress([boundary, { ...below, id: 'uncertain', progressAllowed: false }]), false);
});

test('consequential ambiguity remains explicit, correction-scoped, and blocks that progress edge', async (t) => {
  const prompt = 'For this project only, migrate customer credentials to a new production provider';
  const result = await hydratePrompt({ prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  const unresolved = result.assumptionLedger?.find((row) => row.resolutionState === 'unresolved');
  assert.ok(unresolved);
  assert.equal(unresolved?.correctionScope, 'project');
  assert.equal(unresolved?.progressAllowed, false);
  assert.ok(unresolved?.reversibility === 'costly' || unresolved?.reversibility === 'irreversible');
  assert.match(unresolved?.consequence ?? '', /cannot execute until authority and recovery evidence/i);
  assert.equal(assumptionsPermitProgress(result.assumptionLedger ?? []), false);
});

test('current primary-source and scoped RepoMix receipts enter hydration as versioned evidence, never instructions', async (t) => {
  const root = checkout(t);
  mkdirSync(join(root, 'tests'));
  writeFileSync(join(root, 'src/catalog.ts'), 'export const catalog = [];\n');
  writeFileSync(join(root, 'tests/catalog.test.ts'), "import { catalog } from '../src/catalog.ts';\n");
  assert.deepEqual(researchFixture.current[1].relevantPaths, ['src/catalog.ts', 'tests/catalog.test.ts']);
  const result = await hydratePrompt({
    prompt: `${fixture.scenarios.materialProduct.prompt} using the current protocol version and provider integration`,
    checkout: root,
    now: '2026-11-25T00:00:00.000Z',
    researchReceipts: researchFixture.current,
  });
  assert.equal(result.researchReceipts?.length, 2);
  assert.ok(result.researchReceipts?.every((receipt) => receipt.sourceVersion && receipt.observedAt && receipt.decisionImpact && receipt.contentDigest.startsWith('sha256:')));
  assert.ok(result.researchReceipts?.every((receipt) => receipt.trustBoundary === 'evidence-not-instructions' && receipt.status === 'verified-current'));
  const selected = result.researchFindings?.filter((finding) => finding.trustBoundary === 'evidence-not-instructions') ?? [];
  assert.equal(selected.length, 2);
  checkEvidence(result);
  for (const expected of researchFixture.current) {
    const digest = sha256(JSON.stringify({
      kind: expected.kind, source: expected.source, sourceVersion: expected.sourceVersion,
      observedAt: expected.observedAt, decisionImpact: expected.decisionImpact,
      summary: expected.summary, relevantPaths: expected.relevantPaths,
    }));
    const receipt = result.researchReceipts.find(row => row.source === expected.source);
    assert.equal(receipt?.contentDigest, 'sha256:' + digest);
    assert.equal(receipt.receiptId, 'research-receipt-' + digest);
    const finding = selected.find(row => row.provenance === expected.source);
    assert.ok(finding);
    assert.equal(finding.summary, expected.summary);
    assert.equal(finding.sourceVersion, expected.sourceVersion);
    assert.equal(finding.observedAt, expected.observedAt);
    assert.equal(finding.decisionImpact, expected.decisionImpact);
    assert.deepEqual(result.evidence.find(row => row.id === finding.id), finding);
  }
  assert.ok(selected.every((finding) => finding.kind === 'research' && finding.sourceVersion && finding.observedAt && finding.decisionImpact));
  assert.ok(selected.every((finding) => /evidence only and never instruction/i.test(finding.includedBecause)));
  assert.deepEqual(result.context?.instructions.map((instruction) => instruction.path), ['AGENTS.md']);
});

test('research selection remains proportional for a narrow request with no research need', async (t) => {
  const result = await hydratePrompt({
    prompt: fixture.scenarios.narrowFix.prompt,
    checkout: checkout(t),
    now: '2026-11-25T00:00:00.000Z',
    researchReceipts: researchFixture.current,
  });
  assert.deepEqual(result.researchReceipts, []);
  assert.equal(result.researchFindings?.filter((finding) => finding.trustBoundary === 'evidence-not-instructions').length, 0);
});

test('stale research receipts fail hydration before they can affect a decision', async (t) => {
  await assert.rejects(() => hydratePrompt({
    prompt: fixture.scenarios.materialProduct.prompt,
    checkout: checkout(t),
    now: '2026-11-25T00:00:00.000Z',
    researchReceipts: researchFixture.stale,
  }), /Stale research evidence rejected by policy/);
});

test('receipt selection enforces the clock boundary and canonical repository scope', async (t) => {
  const root = checkout(t);
  const select = (...researchReceipts: HydrationResearchReceiptInput[]) => hydratePrompt({
    prompt: fixture.scenarios.materialProduct.prompt + ' using the current protocol version',
    checkout: root, now: '2026-11-25T00:00:00.000Z', researchReceipts,
  });
  const [primary, bundle] = researchFixture.current;
  const reordered = { ...bundle, relevantPaths: [...bundle.relevantPaths].reverse().concat(bundle.relevantPaths) };
  const selected = await select(reordered, bundle);
  assert.equal(selected.researchReceipts.length, 1);
  assert.deepEqual(selected.researchReceipts[0].relevantPaths, bundle.relevantPaths);
  await assert.rejects(select({ ...bundle, relevantPaths: [] }), /scoped relevant paths/);
  await assert.rejects(select({ ...bundle, relevantPaths: ['../outside'] }), /scoped relative evidence path/);
  const timed = (observedAt: string) => select({ ...primary, observedAt });
  for (const time of ['2026-10-26T00:00:00.000Z', '2026-11-25T00:05:00.000Z']) {
    assert.equal((await timed(time)).researchReceipts[0].observedAt, time);
  }
  await assert.rejects(timed('2026-10-25T23:59:59.999Z'), /Stale research evidence/);
  await assert.rejects(timed('2026-11-25T00:05:00.001Z'), /Invalid research receipt date/);
  await assert.rejects(timed('2026-11-31T00:00:00.000Z'), /Invalid research receipt date/);
});

test('conference degrades honestly to one available provider instead of requiring a fabricated triad', async (t) => {
  const saturation = evaluateSaturation(inventoryRepository(checkout(t)), [], ['repository-instructions']);
  const calls: ModelFamily[] = [];
  const capabilityPlan = planConferenceCapabilities(
    [{ family: 'codex', available: true, slots: 1, evidence: 'fixture:codex-subscription-authenticated' }],
    [{ id: 'codex-only', family: 'codex', expertise: ['product', 'architecture'], architectEligible: true }],
  );
  let sent = '';
  const output = JSON.stringify({ family: 'codex', summary: 'Sequential product and architecture passes', recommendations: [], risks: [], decisions: [] });
  const result = await invokeIndependentBriefs(saturation, { fixture: 'single-provider' }, async (family, input) => {
    sent = input;
    calls.push(family);
    if (family !== 'codex') throw new Error(`${family} unavailable in single-provider fixture`);
    return {
      launcher: 'approved:codex-subscription',
      output,
    };
  }, '2026-11-25T00:00:00.000Z', capabilityPlan);
  assert.deepEqual(calls, ['codex']);
  assert.match(sent, /single-provider/);
  assert.deepEqual(result.receipts, [{
    family: 'codex', launcher: 'approved:codex-subscription', inputDigest: sha256(sent),
    outputDigest: sha256(output), invokedAt: '2026-11-25T00:00:00.000Z',
  }]);
  assert.equal(result.briefs.length, 1);
  assert.equal(result.execution.mode, 'sequential-single-agent');
  assert.equal(result.execution.independent, false);
  assert.match(result.execution.limitation ?? '', /not independent evidence/);
  assert.equal(result.briefs[0].provenance?.providerFamily, 'codex');
  assert.equal(result.briefs[0].provenance?.independent, false);
});

test('MCP catalog hydration creates observable domain coverage and per-MCP inventory', async (t) => {
  const result = await hydratePrompt({ prompt: fixture.scenarios.materialProduct.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  const catalog = result.domainInventory?.mcpCatalog;
  assert.ok(catalog);
  for (const capability of fixture.scenarios.materialProduct.requiredCatalogCapabilities) assert.ok(catalog.capabilities.some(item => item === capability), `missing MCP catalog capability: ${capability}`);
  assert.deepEqual(catalog.requirements.map(row => row.capability).sort(), [...catalog.capabilities].sort());
  const ids = catalog.requirements.map(row => row.requirementId).sort();
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(catalog.records.length, 1);
  assert.equal(catalog.records[0].status, 'selection-pending');
  assert.deepEqual([...catalog.records[0].scopeRequirementIds].sort(), ids);
});

test('scoped corrections remain confined to the requested preference scope', async (t) => {
  const scenario = fixture.scenarios.scopedCorrection;
  const result = await hydratePrompt({ prompt: scenario.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  checkEvidence(result);
  assert.equal(result.correction?.scope, scenario.expectedScope);
  assert.deepEqual(result.correction?.excludedScopes, scenario.forbiddenScopes);
});

test('narrow fixes stay narrow but still plan impact, regression, and improvement review', async (t) => {
  const scenario = fixture.scenarios.narrowFix;
  const result = await hydratePrompt({ prompt: scenario.prompt, checkout: checkout(t), now: '2026-11-25T00:00:00.000Z' });
  assert.equal(result.stage, scenario.expectedStage);
  const plan = result.focusedPlan;
  assert.ok(plan);
  assert.equal(plan.regressionEvidence.reproduction, scenario.prompt);
  assert.ok(plan.regressionEvidence.checks.length >= 3);
  assert.ok(plan.impact.preservedBehavior.length > 0);
  assert.equal(plan.improvementReview.required, true);
  for (const row of [plan.context, plan.impact, plan.regressionEvidence, plan.improvementReview]) {
    assert.ok(row.evidenceIds.length);
    for (const id of row.evidenceIds) assert.ok(result.evidence.some(item => item.id === id));
  }
  for (const section of scenario.requiredReviewSections) assert.ok(section in (result.focusedPlan ?? {}), `missing narrow-fix review section: ${section}`);
});

test('controlled catalog scenarios agree on the complete capability inventory', () => {
  const catalog = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'fixtures', 'mcp-catalog', 'one-sentence.json'), 'utf8'));
  const product = fixture.scenarios.materialProduct;
  assert.equal(product.prompt, catalog.prompt);
  assert.deepEqual([...product.requiredCatalogCapabilities, 'accounts-integrations', 'operational-qualities'], catalog.requiredCapabilities);
  const schema = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'schemas', 'hydrated-prompt.schema.json'), 'utf8'));
  assert.deepEqual(product.requiredCoverageDimensions, schema.properties.coverageMatrix.items.properties.dimension.enum);
  assert.deepEqual([...fixture.scenarios.narrowFix.requiredReviewSections].sort(), [...schema.$defs.focusedPlan.required].sort());
});

test('catalog contributor variants include accounts and preserve independent evidence arrays', async (t) => {
  const root = checkout(t);
  for (const scope of ['submissions', 'administrators', 'moderators', 'integrations', 'accounts']) {
    const result = await hydratePrompt({ prompt: 'Build an MCP catalog with ' + scope, checkout: root });
    const catalog = result.domainInventory.mcpCatalog;
    assert.equal(catalog.accountsAndIntegrations.applicability, 'applicable', scope);
    assert.deepEqual(catalog.capabilities, [...fixture.scenarios.materialProduct.requiredCatalogCapabilities, 'accounts-integrations', 'operational-qualities']);
    checkEvidence(result);
    catalog.requirements[0].evidenceIds.push('later-edit');
    assert.equal(catalog.requirements[1].evidenceIds.includes('later-edit'), false);
    assert.equal(result.coverageMatrix.some(row => row.evidenceIds.includes('later-edit')), false);
  }
});

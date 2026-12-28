import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  isProviderAvailable, assignConferenceResponsibilities, convergeArchitecture, discoverProviderSlotCapabilities, evaluateConferenceRiskGate, evaluateSaturation, executeResearch, inventoryRepository,
  invokeIndependentBriefs, invokeProviderCritiqueRound, planConferenceCapabilities, resolveCodexLedConference, selectConferenceRoster, type ModelFamily, type Specialist,
} from '../bin/evidence-gated-deliberation.ts';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const tempRoot = mkdtempSync(join(tmpdir(), 'deliberation-'));
after(() => rmSync(tempRoot, { recursive: true, force: true }));

function fixture() {
  const root = mkdtempSync(join(tempRoot, 'estate-'));
  mkdirSync(join(root, 'openspec'), { recursive: true });
  mkdirSync(join(root, 'src'), { recursive: true });
  mkdirSync(join(root, 'tests'), { recursive: true });
  writeFileSync(join(root, 'AGENTS.md'), 'Use theme.tools and ui.theme.tools.');
  writeFileSync(join(root, 'openspec', 'design.md'), 'architecture');
  writeFileSync(join(root, 'src', 'app.ts'), 'export {};');
  writeFileSync(join(root, 'tests', 'app.test.ts'), 'test');
  writeFileSync(join(root, 'package.json'), '{}');
  writeFileSync(join(root, 'wrangler.toml'), 'name = "fixture"');
  return root;
}

test('inventory captures provenance and shared-estate gaps', () => {
  const inventory = inventoryRepository(fixture(), 'abc123');
  assert.ok(inventory.entries.some((e) => e.domain === 'repository-instructions'));
  assert.ok(inventory.entries.some((e) => e.domain === 'openspec-architecture'));
  assert.ok(inventory.entries.some((e) => e.domain === 'source-tests'));
  assert.ok(inventory.entries.some((e) => e.domain === 'deployment'));
  assert.deepEqual(inventory.sharedServices.map((s) => s.name).sort(), ['theme.tools', 'ui.theme.tools']);
  assert.ok(inventory.entries.every((e) => e.digest && e.provenance));
});

test('research requires approved rail, citations, freshness, and more than canned queries', async () => {
  const requests = [
    { domain: 'primary-sources' as const, query: 'official docs', budget: 2 },
    { domain: 'competitors-substitutes' as const, query: 'competitors', budget: 2 },
  ];
  const receipts = await executeResearch(requests, async (request) => ({
    rail: 'approved:fake-browser', findings: [{ url: `https://example.test/${request.domain}`, title: request.domain, observedAt: '2026-11-22T00:00:00.000Z', excerpt: 'observed evidence', sourceType: request.domain === 'primary-sources' ? 'primary' : 'competitor' }],
  }), Date.parse('2026-11-22T01:00:00.000Z'));
  assert.equal(receipts.length, 2);
  assert.ok(receipts.every((receipt) => receipt.coverage.satisfied && receipt.coverage.citedSources <= receipt.coverage.budget));
  await assert.rejects(() => executeResearch([requests[0]], async () => ({ rail: 'approved:fake-browser', findings: [] })));
  await assert.rejects(() => executeResearch([requests[0]], async () => ({ rail: 'unapproved', findings: [] })));
});

test('research rejects forged rails, unsafe URLs, future/stale dates, wrong source types, and conflicting duplicates', async () => {
  const request = { domain: 'primary-sources' as const, query: 'official docs', budget: 3 };
  const now = Date.parse('2026-11-22T01:00:00.000Z');
  const finding = { url: 'https://docs.example.test/guide', title: 'Guide', observedAt: '2026-11-22T00:00:00.000Z', excerpt: 'evidence', sourceType: 'primary' as const };
  await assert.rejects(() => executeResearch([request], async () => ({ rail: 'approved:browser:forged', findings: [finding] }), now), /Unapproved/);
  await assert.rejects(() => executeResearch([request], async () => ({ rail: 'approved:browser', findings: [{ ...finding, url: 'http://docs.example.test' }] }), now), /Untrusted/);
  await assert.rejects(() => executeResearch([request], async () => ({ rail: 'approved:browser', findings: [{ ...finding, observedAt: '2027-01-01T00:00:00Z' }] }), now), /Invalid research finding/);
  await assert.rejects(() => executeResearch([request], async () => ({ rail: 'approved:browser', findings: [{ ...finding, sourceType: 'competitor' }] }), now), /cannot satisfy/);
  await assert.rejects(() => executeResearch([request], async () => ({ rail: 'approved:browser', findings: [finding, { ...finding, url: `${finding.url}#fragment`, excerpt: 'contradiction' }] }), now), /Conflicting duplicate/);
  await assert.rejects(() => executeResearch([request], async () => ({ rail: 'approved:browser', findings: [finding] }), now, 30 * 86400_000, new Set(['approved:other'])), /Unapproved/);
});

test('saturation fails closed before conference', async () => {
  const inventory = inventoryRepository(fixture());
  const saturation = evaluateSaturation(inventory, [], ['repository-instructions', 'primary-sources']);
  assert.equal(saturation.ready, false);
  await assert.rejects(() => invokeIndependentBriefs(saturation, {}, async () => ({ launcher: 'approved:fake', output: '{}' })), /blocked/);
  const incompleteBlocker = evaluateSaturation(inventory, [], ['primary-sources'], {
    'primary-sources': { status: 'externally-blocked', reason: 'browser rail unavailable' },
  });
  assert.equal(incompleteBlocker.ready, false);
  const provenBlocker = evaluateSaturation(inventory, [], ['primary-sources'], {
    'primary-sources': { status: 'externally-blocked', reason: 'browser rail unavailable', independentPrerequisitesComplete: true },
  });
  assert.equal(provenBlocker.ready, false);
  await assert.rejects(() => invokeIndependentBriefs(provenBlocker, {}, async () => ({ launcher: 'approved:fake', output: '{}' })), /blocked/);
});

test('research conflicts block saturation until explicitly dispositioned with evidence', async () => {
  const inventory = inventoryRepository(fixture());
  const observedAt = '2026-11-22T00:00:00Z';
  const research = await executeResearch([{ domain: 'primary-sources', query: 'official facts', budget: 1 }], async () => ({
    rail: 'approved:browser',
    findings: [{ url: 'https://example.test/fact', title: 'Fact', observedAt, excerpt: 'documented fact', sourceType: 'primary' }],
    conflicts: ['official sources disagree on retention'],
  }), Date.parse('2026-11-22T01:00:00Z'));
  assert.equal(evaluateSaturation(inventory, research, ['primary-sources']).ready, false);
  assert.equal(evaluateSaturation(inventory, research, ['primary-sources'], {}, [{ conflict: 'official sources disagree on retention', resolution: 'Use the newer versioned contract', evidence: [research[0].digest] }]).ready, true);
});

test('three approved launchers receive identical evidence without peer output leakage', async () => {
  const inventory = inventoryRepository(fixture());
  const saturation = evaluateSaturation(inventory, [], ['repository-instructions']);
  const inputs: Array<{ family: ModelFamily; input: string }> = [];
  const result = await invokeIndependentBriefs(saturation, { immutable: 'bundle' }, async (family, input) => {
    inputs.push({ family, input });
    return { launcher: `approved:fake-${family}`, output: JSON.stringify({ family, summary: `${family} view`, recommendations: [], risks: [], decisions: [] }) };
  });
  assert.equal(result.briefs.length, 3);
  assert.equal(new Set(result.receipts.map((r) => r.family)).size, 3);
  assert.ok(inputs.every(({ input }) => input.includes('"immutable":"bundle"') && !input.includes(' view')));
});

const candidates: Specialist[] = [
  { id: 'claude-architect', expertise: ['architecture', 'auth'], family: 'claude', architectEligible: true },
  { id: 'codex-architect', expertise: ['architecture', 'security'], family: 'codex', architectEligible: true },
  { id: 'gemini-market', expertise: ['competitor', 'architecture'], family: 'gemini', architectEligible: true },
  { id: 'codex-payments', expertise: ['payment'], family: 'codex', architectEligible: false },
  { id: 'gemini-seo', expertise: ['seo'], family: 'gemini', architectEligible: false },
];

test('seeded roster is reproducible, varies by seed, excludes irrelevant roles, and adds second architect for risk', () => {
  const a = selectConferenceRoster('seed-a', 'payment auth architecture', candidates);
  const repeated = selectConferenceRoster('seed-a', 'payment auth architecture', candidates);
  const b = selectConferenceRoster('seed-b', 'payment auth architecture', candidates);
  assert.deepEqual(a, repeated);
  assert.notDeepEqual(a.participants.map((p) => p.id), b.participants.map((p) => p.id));
  assert.equal(a.secondArchitect, true);
  assert.ok(!a.participants.some((p) => p.id === 'gemini-seo'));
  assert.ok(a.diversity.families >= 2);
});

test('high-risk roster fails closed when no second eligible architect exists', () => {
  assert.throws(() => selectConferenceRoster('seed', 'payment security migration', candidates.filter((item) => item.id !== 'codex-architect' && item.id !== 'gemini-market')), /second eligible architect/);
});

test('Codex-led conference assigns complementary responsibilities and emits typed exchange and resolution receipts', async () => {
  const participants = candidates.slice(0, 3);
  const assignments = assignConferenceResponsibilities(participants);
  assert.equal(assignments.find((item) => item.responsibility === 'lead-resolution')?.family, 'codex');
  assert.ok(assignments.some((item) => item.responsibility === 'product-completeness'));
  assert.ok(assignments.some((item) => item.responsibility === 'architecture-verification'));
  const briefs = (['claude', 'codex', 'gemini'] as ModelFamily[]).map((family) => ({ family, summary: family, recommendations: [], risks: [], decisions: [] }));
  const previousDissent = { topic: 'scope', position: 'previous position', evidence: ['source'],
    resolutionOwner: 'codex-architect', providerReceipt: 'previous-host-receipt' };
  const prior = [{ family: 'codex' as const, materialDeltas: [], dissent: [previousDissent] }];
  const invoked = await invokeProviderCritiqueRound(2, briefs, prior, participants, async (family, input) => {
    const parsed = JSON.parse(input);
    assert.equal(parsed.prior[0].dissent[0].resolutionOwner, previousDissent.resolutionOwner);
    assert.equal(parsed.prior[0].dissent[0].providerReceipt, undefined);
    assert.equal(parsed.unresolvedDissent[0].topic, previousDissent.topic);
    assert.equal(parsed.unresolvedDissent[0].providerReceipt, undefined);
    return { launcher: `approved:fixture-${family}`, output: JSON.stringify({
      family,
      materialDeltas: [],
      dissent: [{ topic: 'scope', position: `${parsed.responsibility} view`, evidence: [`evidence:${family}`], resolutionOwner: 'codex-architect' }],
      decisions: [{ topic: 'scope', position: `decision:${family}` }],
      alternatives: [{ topic: 'scope', option: `alternative:${family}`, disposition: 'retain', basis: `basis:${family}` }],
      evidence: [`receipt:${family}`],
      unresolvedAssumptions: [`assumption:${family}`],
      revision: `revision:${family}`,
    }) };
  }, '2026-11-25T00:00:00.000Z', assignments, [previousDissent]);
  assert.equal(previousDissent.providerReceipt, 'previous-host-receipt');
  assert.equal(invoked.exchanges.length, 3);
  assert.ok(invoked.exchanges.every((exchange) => exchange.receiptId.length === 64 && exchange.providerReceipt.length === 64));
  const resolution = resolveCodexLedConference(assignments, invoked.exchanges, true);
  assert.equal(resolution.lead.family, 'codex');
  assert.equal(resolution.decisions.length, 3);
  assert.equal(resolution.alternatives.length, 3);
  assert.equal(resolution.disagreements.length, 3);
  assert.equal(resolution.evidence.length, 6);
  assert.equal(resolution.unresolvedAssumptions.length, 3);
  const schema = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'schemas', 'architecture-conference.schema.json'), 'utf8'));
  assert.deepEqual(validateSchemaInstance(schema, resolution), []);
});

test('capability planning distinguishes two-agent, combined-role, and sequential single-agent provenance', () => {
  const twoAgentParticipants: Specialist[] = [
    { id: 'codex-lead', family: 'codex', expertise: ['architecture'], architectEligible: true },
    { id: 'claude-product', family: 'claude', expertise: ['product'], architectEligible: true },
  ];
  const twoAgent = planConferenceCapabilities([
    { family: 'codex', available: true, slots: 1, evidence: 'codex-auth' },
    { family: 'claude', available: true, slots: 1, evidence: 'claude-auth' },
  ], twoAgentParticipants);
  assert.equal(twoAgent.mode, 'two-agent');
  assert.equal(twoAgent.independent, true);
  assert.deepEqual(new Set(twoAgent.assignments.map((assignment) => assignment.responsibility)), new Set(['lead-resolution', 'product-completeness', 'architecture-verification']));

  const oneParticipant = [{ id: 'codex-only', family: 'codex' as const, expertise: ['product', 'architecture'], architectEligible: true }];
  const combined = planConferenceCapabilities([{ family: 'codex', available: true, slots: 2, evidence: 'two-codex-slots' }], oneParticipant);
  assert.equal(combined.mode, 'combined-role');
  assert.equal(combined.independent, false);
  const sequential = planConferenceCapabilities([{ family: 'codex', available: true, slots: 1, evidence: 'one-codex-slot' }], oneParticipant);
  assert.equal(sequential.mode, 'sequential-single-agent');
  assert.equal(sequential.independent, false);
  assert.match(sequential.limitation ?? '', /not independent evidence/);
});

test('provider discovery treats installation without authenticated availability as unavailable', () => {
  const capabilities = discoverProviderSlotCapabilities({
    claude: { installed: true },
    codex: { installed: true, authenticated: true, available: true },
    gemini: { installed: false },
  }, { codex: 2 });
  assert.deepEqual(capabilities.map(({ family, available, slots }) => ({ family, available, slots })), [
    { family: 'claude', available: false, slots: 0 },
    { family: 'codex', available: true, slots: 2 },
    { family: 'gemini', available: false, slots: 0 },
  ]);
  assert.ok(capabilities.every((capability) => capability.evidence.startsWith('provider-capability-snapshot:')));
});

test('explicit inference unavailability overrides installation and authentication', () => {
  const [claude, codex, gemini] = discoverProviderSlotCapabilities({
    claude: { installed: true, authenticated: true },
    codex: { available: true },
    gemini: { installed: true, authenticated: true, available: false },
  }, { gemini: 4 });
  assert.equal(claude.slots, 1);
  assert.equal(codex.slots, 1);
  assert.equal(gemini.available, false);
  assert.equal(gemini.slots, 0);
  assert.match(gemini.evidence, /available=false$/);
});

test('provider discovery rejects inconsistent and malformed availability', () => {
  for (const status of [
    { available: true, authenticated: false }, { available: true, installed: false },
    { available: true, authenticated: 'false' }, { available: true, installed: null },
    Object.create({ available: true }), [true],
  ]) {
    const [claude] = discoverProviderSlotCapabilities({ claude: status });
    assert.equal(claude.slots, 0);
  }
});

test('native Antigravity status grants no separate Gemini slot', () => {
  const snapshot = { agy: { installed: true, authenticated: true } };
  assert.equal(isProviderAvailable(snapshot, 'antigravity'), true);
  assert.equal(isProviderAvailable({ ...snapshot, antigravity: { available: true } }, 'antigravity'), true);
  assert.equal(discoverProviderSlotCapabilities(snapshot)[2].slots, 0);
});

test('cross-critique preserves dissent and blocks compilation until architecture fixed point', async () => {
  const briefs = (['claude', 'codex', 'gemini'] as ModelFamily[]).map((family) => ({ family, summary: family, recommendations: [], risks: [], decisions: [] }));
  const result = await convergeArchitecture(briefs, async (round) => (['claude', 'codex', 'gemini'] as ModelFamily[]).map((family) => ({
    family, materialDeltas: round === 1 ? ['tenant contract unresolved'] : [], dissent: [{ topic: 'tenant contract', position: `${family} position`, evidence: [`${family}-receipt`], ...(round > 1 ? { resolutionOwner: 'codex-architect', providerReceipt: `${family}-resolution-receipt` } : {}) }],
  })));
  assert.equal(result.converged, true);
  assert.equal(result.rounds.length, 2);
  assert.equal(result.dissent.length, 3);
  const unresolved = await convergeArchitecture(briefs, async () => (['claude', 'codex', 'gemini'] as ModelFamily[]).map((family) => ({ family, materialDeltas: [], dissent: [{ topic: 'auth', position: family, evidence: ['receipt'] }] })), 2);
  assert.equal(unresolved.converged, false);
  assert.equal(unresolved.dissent.length, 3);
  const blocked = await convergeArchitecture(briefs, async () => (['claude', 'codex', 'gemini'] as ModelFamily[]).map((family) => ({ family, materialDeltas: ['still material'], dissent: [] })), 2);
  assert.equal(blocked.converged, false);
  assert.match(blocked.blocker!, /OpenSpec compilation is blocked/);
});

test('roster fallback uses architect eligibility and retains an eligible Codex lead', () => {
  const lead = { id: 'local-reviewer', expertise: ['git'], family: 'codex' as const, architectEligible: true };
  const specialist = { id: 'documentation-reviewer', expertise: ['markdown'], family: 'claude' as const, architectEligible: false };
  assert.deepEqual(selectConferenceRoster('fixture', 'Organize folders', [lead]).participants, [lead]);
  const selected = selectConferenceRoster('fixture', 'Review Markdown', [lead, specialist]).participants;
  assert.ok(selected.includes(lead));
  assert.ok(selected.includes(specialist));

  const conferenceLead = { ...lead, architectEligible: false };
  const independentArchitect = { ...specialist, architectEligible: true };
  const fallback = selectConferenceRoster('fixture', 'Review Markdown', [conferenceLead, independentArchitect]);
  assert.ok(fallback.participants.includes(conferenceLead));
  assert.equal(fallback.secondArchitect, false);
  assert.throws(
    () => selectConferenceRoster('fixture', 'Review Markdown migration', [conferenceLead, independentArchitect]),
    /requires a second eligible architect/,
  );
});

test('research dispatch overlaps independent queries without reordering their receipts', async () => {
  const requests = ['first', 'second', 'third'].map((query) => ({ domain: 'primary-sources' as const, query, budget: 1 }));
  const now = Date.now();
  let active = 0;
  let peak = 0;
  const receipts = await executeResearch(requests, async ({ query }) => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, query === 'first' ? 8 : 1));
    active -= 1;
    return { rail: 'approved:fixture', findings: [{ url: `https://example.test/${query}`, title: query, excerpt: 'Verified fixture', observedAt: new Date(now).toISOString(), sourceType: 'primary' }] };
  }, now, undefined, undefined, 2);
  assert.equal(peak, 2);
  assert.deepEqual(receipts.map(({ request }) => request.query), ['first', 'second', 'third']);
});

test('live research observations are checked when the reply arrives', async () => {
  const [receipt] = await executeResearch([{ domain: 'primary-sources', query: 'fixture', budget: 1 }], async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    return { rail: 'approved:fixture', findings: [{
      url: 'https://example.test/fixture', title: 'Fixture', excerpt: 'Observed after dispatch',
      observedAt: new Date().toISOString(), sourceType: 'primary',
    }] };
  });
  assert.equal(receipt.coverage.satisfied, true);
});

test('alternative research requires distinct evidence while permitting shared context', async () => {
  let distinct = false;
  const requests = [
    { domain: 'primary-sources' as const, query: 'Primary specification', budget: 1 },
    { domain: 'competitors-substitutes' as const, query: 'Alternative implementation', budget: 2 },
  ];
  const research = () => executeResearch(requests, async ({ domain }) => {
    const primary = domain === 'primary-sources';
    const sourceType = primary ? 'primary' as const : 'substitute' as const;
    const finding = { title: 'Source', excerpt: 'Observed evidence', observedAt: new Date().toISOString(), sourceType };
    return { rail: 'approved:fixture', findings: [
      { ...finding, url: primary ? 'https://example.test/spec' : 'https://example.test/spec#alternative' },
      ...(!primary && distinct ? [{ ...finding, url: 'https://alternative.test/docs' }] : []),
    ] };
  });
  await assert.rejects(research(), /Alternative research requires at least one distinct source/);
  distinct = true;
  assert.equal((await research())[1].findings.length, 2);
});

test('native research retries an unobserved citation and accepts only the exact fresh observation', async () => {
  const { createLocalCodexResearch } = await import('../bin/local-codex-deliberation.ts');
  const root = mkdtempSync(join(tempRoot, 'codex-native-research-'));
  try {
    const executable = join(root, 'codex-fixture.cjs');
    writeFileSync(executable, `#!/usr/bin/env node
const prompt = require('node:fs').readFileSync(0, 'utf8');
const retry = prompt.includes('previous selection was not present');
const url = 'https://example.com/observed';
const events = [
  {type:'thread.started',thread_id:retry?'retry-session':'first-session'},
  {type:'item.completed',item:{type:'web_search',results:[{type:'text_result',url,title:'Observed',snippet:'Observed evidence'}]}},
  {type:'item.completed',item:{type:'agent_message',text:JSON.stringify({sources:[
    retry && !prompt.includes('permanent mismatch') ? {url} : {refId:'unobserved-id'}
  ]})}},
  {type:'turn.completed'},
];
for (const event of events) console.log(JSON.stringify(event));
`, { mode: 0o755 });
    const research = createLocalCodexResearch({ checkout: root, executable });
    const request = { domain: 'primary-sources' as const, query: 'test retry', budget: 1 };
    const result = await research(request);
    assert.equal(result.sessionId, 'retry-session');
    assert.deepEqual(result.findings.map(({ url }) => url), ['https://example.com/observed']);
    await assert.rejects(research({ ...request, query: 'permanent mismatch' }), /absent from the observed search results/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('inventory binds exact content and escapes file URL delimiters', () => {
  const root = fixture();
  const path = join(root, 'src', 'input#1.bin');
  const entry = (value: number) => {
    writeFileSync(path, Buffer.from([value]));
    return inventoryRepository(root).entries.find((item) => item.path.endsWith('.bin'))!;
  };
  const first = entry(0xff);
  assert.notEqual(first.digest, entry(0xfe).digest);
  assert.ok(first.provenance.endsWith('input%231.bin'));
});

test('research snapshots requests before dispatch and preserves the submitted budget', async () => {
  const request = { domain: 'primary-sources' as const, query: 'source', budget: 1 };
  const [receipt] = await executeResearch([request], async (input) => {
    input.budget = 2;
    return { rail: 'approved:browser', findings: ['a', 'b'].map((title) => ({
      url: `https://example.test/${title}`, title, excerpt: title, sourceType: 'primary' as const, observedAt: new Date().toISOString(),
    })) };
  });
  assert.equal(receipt.findings.length, 1);
  assert.equal(request.budget, 1);
  request.query = 'changed';
  assert.equal(receipt.request.query, 'source');
});

test('saturation rejects blank waivers, changed receipts and empty conflict references', async () => {
  const inventory = inventoryRepository(fixture());
  assert.equal(evaluateSaturation(inventory, [], ['primary-sources'], {
    'primary-sources': { status: 'irrelevant', reason: ' ' },
  }).ready, false);
  const research = await executeResearch([{ domain: 'primary-sources', query: 'official', budget: 1 }], async () => ({
    rail: 'approved:browser', conflicts: ['inconsistent'], findings: [{
      url: 'https://example.test/', title: 'Title', excerpt: 'Content', sourceType: 'primary', observedAt: new Date().toISOString(),
    }],
  }));
  const resolution = { conflict: 'inconsistent', resolution: 'confirmed', evidence: [' '] };
  assert.equal(evaluateSaturation(inventory, research, ['primary-sources'], {}, [resolution]).ready, false);
  research[0].conflicts = [];
  assert.equal(evaluateSaturation(inventory, research, ['primary-sources']).ready, false);
});

test('invalid research clock and freshness inputs stop before dispatch', async () => {
  for (const [clock, freshness] of [[NaN, 1], [Date.now(), Infinity], [Date.now(), -1]]) {
    await assert.rejects(executeResearch([], async () => ({ rail: 'approved:browser', findings: [] }), clock, freshness), /clock|freshness/);
  }
});

test('provider briefs and critiques require typed fields and concrete launcher identities', async () => {
  const saturation = evaluateSaturation(inventoryRepository(fixture()), [], ['repository-instructions']);
  for (const launcher of ['approved:fake', 'approved:']) {
    await assert.rejects(invokeIndependentBriefs(saturation, {}, async (family) => ({
      launcher, output: JSON.stringify({ family, summary: 'brief', recommendations: [], risks: [], decisions:
        launcher === 'approved:' ? [] : [{ topic: 'choice', position: 'keep', material: 'false' }] }),
    })), /Invalid|Unapproved/);
  }
  for (const invalid of [{ materialDeltas: [false] }, { dissent: [{ topic: 'scope', position: 'check', evidence: [' '] }] },
    { alternatives: [{ topic: 'scope', option: 'first', disposition: 'unknown', basis: 'source' }] }]) {
    await assert.rejects(invokeProviderCritiqueRound(1, [], [], candidates.slice(0, 3), async (family) => ({
      launcher: 'approved:fixture', output: JSON.stringify({ family, materialDeltas: [], dissent: [], ...invalid }),
    })), /Invalid/);
  }
});

test('provider slots honor zero and reject invalid or duplicate capacity claims', () => {
  const [cap] = discoverProviderSlotCapabilities({ claude: { available: true } }, { claude: 0 });
  assert.equal(cap.slots, 0);
  assert.equal(cap.available, false);
  assert.throws(() => discoverProviderSlotCapabilities({}, { codex: Infinity }), /slot/);
  const capability = { family: 'codex' as const, available: true, slots: 1, evidence: 'fixture' };
  assert.throws(() => planConferenceCapabilities([capability, capability], candidates), /capability/);
  assert.throws(() => planConferenceCapabilities([{ ...capability, slots: 1.5 }], candidates), /capability/);
});

test('risk review requires literal approval, assigned families and meaningful evidence', () => {
  const plan = planConferenceCapabilities(candidates.slice(0, 2).map(({ family }) => ({ family, available: true, slots: 1, evidence: family })), candidates);
  const review = { authorized: true, passed: true, authorityEvidence: 'owner', grantedScopes: ['payments' as const],
    reviewerFamilies: ['claude' as const, 'codex' as const], evidence: ['review:claude', 'review:codex'] };
  for (const invalid of [{ authorized: 'false' }, { passed: 1 }, { reviewerFamilies: ['codex', 'gemini'] }, { evidence: [' '] }]) {
    assert.equal(evaluateConferenceRiskGate('Review billing', { ...review, ...invalid } as typeof review, plan).decision, 'block');
  }
  assert.equal(evaluateConferenceRiskGate('Review payments', undefined, plan).decision, 'block');
  const receipt = evaluateConferenceRiskGate('Review billing', review, plan);
  assert.equal(receipt.decision, 'allow');
  review.evidence.length = 0;
  assert.deepEqual(receipt.evidence, ['review:claude', 'review:codex']);
});

test('conference resolution requires unmodified exchanges covering all assignments', async () => {
  const participants = candidates.slice(0, 3);
  const assignments = assignConferenceResponsibilities(participants);
  const { exchanges } = await invokeProviderCritiqueRound(1, [], [], participants, async (family) => ({
    launcher: 'approved:fake', output: JSON.stringify({ family, materialDeltas: [], dissent: [] }),
  }));
  assert.throws(() => resolveCodexLedConference(assignments, exchanges.slice(1), true), /exchange/i);
  exchanges[0].revision = 'edited';
  assert.throws(() => resolveCodexLedConference(assignments, exchanges, true), /exchange/i);
});

test('dissent survives key collisions and callback mutation across rounds', async () => {
  const brief = { family: 'codex' as const, summary: 'review', decisions: [], risks: [], recommendations: [] };
  const result = await convergeArchitecture([brief], async (round, _, prior, unresolved) => {
    if (round === 2) {
      prior[0].materialDeltas.length = 0;
      for (const row of unresolved) Object.assign(row, { resolutionOwner: 'forged', providerReceipt: 'forged' });
    }
    return [{ family: 'codex', materialDeltas: round === 1 ? ['revise'] : [], dissent: round === 1 ? [
      { topic: 'a:b', position: 'c', evidence: ['first'] },
      { topic: 'a', position: 'b:c', evidence: ['second'], resolutionOwner: 'lead', providerReceipt: 'approved' },
    ] : [] }];
  }, 2);
  assert.equal(result.converged, false);
  assert.equal(result.dissent.length, 2);
  assert.deepEqual(result.rounds[0].materialDeltas, ['revise']);
  assert.deepEqual(result.rounds[0].critiques[0].materialDeltas, ['revise']);
  await assert.rejects(convergeArchitecture([brief], async () => [], 0), /round/i);
});

test('conference exchanges retain only schema fields for decisions and alternatives', async () => {
  const participants = candidates.slice(0, 3);
  const { exchanges } = await invokeProviderCritiqueRound(1, [], [], participants, async (family) => ({
    launcher: 'approved:fake', output: JSON.stringify({
      family, materialDeltas: [], dissent: [],
      decisions: [{ topic: 'scope', position: 'keep', material: true }],
      alternatives: [{ topic: 'scope', option: 'change', basis: 'fixture', disposition: 'reject', extra: true }],
    }),
  }));
  const resolution = resolveCodexLedConference(assignConferenceResponsibilities(participants), exchanges, true);
  const schema = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'schemas', 'architecture-conference.schema.json'), 'utf8'));
  assert.deepEqual(validateSchemaInstance(schema, resolution), []);
});

test('each conflict decision must cover exactly the reporting sources and survive replay', async () => {
  const inventory = inventoryRepository(fixture());
  const conflict = 'retention mismatch';
  const research = await executeResearch(['a', 'b', 'other'].map(query => ({
    domain: 'primary-sources' as const, query, budget: 1,
  })), async ({ query }) => ({
    rail: 'approved:browser', conflicts: query === 'other' ? [] : [conflict],
    findings: [{ url: `https://example.test/${query}`, title: query, observedAt: new Date().toISOString(), excerpt: query, sourceType: 'primary' }],
  }));
  const check = (...decisions: Array<{ conflict: string; resolution: string; evidence: string[] }>) =>
    evaluateSaturation(inventory, research, ['primary-sources'], {}, decisions);
  const evidence = [research[0].digest, research[1].findings[0].url];
  const decision = { conflict, resolution: 'Follow the dated specification', evidence };
  for (const citations of [['unknown'], [research[2].digest], evidence.slice(1), [...evidence, 'unverified']]) {
    assert.equal(check({ ...decision, evidence: citations }).ready, false);
  }
  assert.equal(check(decision, { ...decision, resolution: 'Opposite conclusion' }).ready, false);
  const result = check(decision);
  assert.equal(result.ready, true);
  assert.notEqual(result.digest, check({ ...decision, resolution: 'Apply the exception' }).digest);
  evidence.length = 0;
  assert.equal(result.conflictDispositions?.[0].evidence.length, 2);
  result.conflictDispositions![0].resolution = 'Edited';
  let calls = 0;
  await assert.rejects(invokeIndependentBriefs(result, {}, async () => {
    calls++;
    throw new Error('unexpected provider');
  }), /saturation gate/);
  assert.equal(calls, 0);
});

test('empty requirements and contradictory receipt metadata cannot prove coverage', async () => {
  const inventory = inventoryRepository(fixture());
  assert.equal(evaluateSaturation(inventory, [], []).ready, false);
  const [receipt] = await executeResearch([{ domain: 'primary-sources', query: 'docs', budget: 2 }], async () => ({
    rail: 'approved:browser', findings: [{ url: 'https://example.test/d', title: 'docs', observedAt: new Date().toISOString(), excerpt: 'docs', sourceType: 'primary' }],
  }));
  const { digest: original, ...base } = receipt;
  const { createHash } = await import('node:crypto');
  for (const invalid of [
    { ...base, coverage: { ...base.coverage, budget: 1 } },
    { ...base, cache: { ...base.cache, key: 'wrong' } },
    { ...base, findings: [{ ...base.findings[0], sourceType: 'competitor' as const }] },
    { ...base, findings: [...base.findings, ...base.findings], coverage: { ...base.coverage, citedSources: 2 } },
  ]) {
    const digest = createHash('sha256').update(JSON.stringify(invalid)).digest('hex');
    assert.notEqual(digest, original);
    assert.equal(evaluateSaturation(inventory, [{ ...invalid, digest }], ['primary-sources']).ready, false);
  }
});

test('research rejects coercible rail names and malformed conflicts without leaking URL credentials', async () => {
  const request = { domain: 'primary-sources' as const, query: 'docs', budget: 1 };
  const finding = { url: 'https://example.test/', title: 'docs', observedAt: new Date().toISOString(), excerpt: 'docs', sourceType: 'primary' as const };
  const collect = (overrides: object) => executeResearch([request], async () => ({ rail: 'approved:browser', findings: [finding], ...overrides }));
  await assert.rejects(collect({ rail: ['approved:browser'] }), /Unapproved/);
  await assert.rejects(collect({ conflicts: [' '] }), /conflict/);
  await assert.rejects(collect({ findings: [{ ...finding, url: 'https://user:private@example.test/' }] }),
    (error: Error) => error.message.includes('Untrusted') && !error.message.includes('private'));
});

test('combining separately collected research still requires a distinct alternative source', async () => {
  const collect = (domain: 'primary-sources' | 'competitors-substitutes') =>
    executeResearch([{ domain, query: 'comparison', budget: 1 }], async () => ({
      rail: 'approved:browser', findings: [{
        url: 'https://example.test/shared', title: 'Source', excerpt: 'Observed', observedAt: new Date().toISOString(),
        sourceType: domain === 'primary-sources' ? 'primary' : 'substitute',
      }],
    }));
  const research = [...await collect('primary-sources'), ...await collect('competitors-substitutes')];
  assert.equal(evaluateSaturation(inventoryRepository(fixture()), research, ['primary-sources', 'competitors-substitutes']).ready, false);
});

test('research dates reject calendar rollover and local times but allow publication days and offsets', async () => {
  const collect = (observedAt: string, publishedAt = '2024-02-29') => executeResearch([
    { domain: 'primary-sources', query: 'docs', budget: 1 },
  ], async () => ({
    rail: 'approved:browser',
    findings: [{ url: 'https://example.test/', title: 'docs', observedAt, publishedAt, excerpt: 'docs', sourceType: 'primary' }],
  }), Date.parse('2026-03-03T00:00:00Z'));
  await assert.rejects(collect('2026-02-29T12:00:00Z'), /Invalid research finding/);
  await assert.rejects(collect('2026-03-01T12:00:00'), /Invalid research finding/);
  await assert.rejects(collect('2026-03-01T12:00:00Z', '2025-02-29'), /Invalid publication date/);
  assert.equal((await collect('2026-03-01T00:01:00+05:30'))[0].coverage.satisfied, true);
});

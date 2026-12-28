import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assignConferenceResponsibilities,
  invokeProviderCritiqueRound,
  resolveCodexLedConference,
} from '../bin/evidence-gated-deliberation.ts';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';
import schema from '../schemas/architecture-conference.schema.json' with { type: 'json' };

const participants = ['codex', 'claude', 'gemini'].map((family, index) => ({
  id: family,
  family,
  expertise: [['architecture'], ['product'], ['verification']][index],
  architectEligible: true,
}));
const assignments = assignConferenceResponsibilities(participants);
const { exchanges } = await invokeProviderCritiqueRound(
  1,
  [],
  [],
  participants,
  async (family) => ({
    launcher: 'approved:fixture',
    output: JSON.stringify({
      family,
      materialDeltas: [],
      dissent: [{ topic: 'latency', position: 'measure first', evidence: ['report'] }],
      decisions: [{ topic: 'scope', position: 'keep' }],
      alternatives: [{ topic: 'scope', option: 'extend', disposition: 'defer', basis: 'cost' }],
      evidence: ['report'],
      unresolvedAssumptions: ['capacity'],
    }),
  }),
  '2026-01-01T00:00:00.000Z',
  assignments,
);
const resolution = resolveCodexLedConference(assignments, exchanges, false);

test('shared conclusions survive aggregation while evidence and assumptions collapse', () => {
  assert.equal(resolution.decisions.length, 3);
  assert.equal(resolution.alternatives.length, 3);
  assert.equal(resolution.disagreements.length, 3);
  assert.deepEqual(resolution.evidence, ['report']);
  assert.deepEqual(resolution.unresolvedAssumptions, ['capacity']);
  assert.deepEqual(validateSchemaInstance(schema, resolution), []);
});

for (const field of ['exchanges', 'evidence', 'unresolvedAssumptions']) {
  test(`reject repeated ${field} even at a valid array length`, () => {
    const record = structuredClone(resolution);
    record[field][1] = record[field][0];
    assert.deepEqual(validateSchemaInstance(schema, record), [`$.${field}: uniqueItems`]);
  });
}

for (const [path, mutate] of [
  ['lead.participantId', (row, value) => { row.lead.participantId = value; }],
  ['decisions[0].topic', (row, value) => { row.decisions[0].topic = value; }],
  ['alternatives[0].basis', (row, value) => { row.alternatives[0].basis = value; }],
  ['disagreements[0].position', (row, value) => { row.disagreements[0].position = value; }],
  ['disagreements[0].evidence[0]', (row, value) => { row.disagreements[0].evidence[0] = value; }],
  ['evidence[0]', (row, value) => { row.evidence[0] = value; }],
  ['unresolvedAssumptions[0]', (row, value) => { row.unresolvedAssumptions[0] = value; }],
]) {
  test(`reject whitespace-only ${path}`, () => {
    const record = structuredClone(resolution);
    mutate(record, ' \n\t\u00a0');
    assert.deepEqual(validateSchemaInstance(schema, record), [`$.${path}: pattern`]);
  });
}

test('keep digest, assignment, disposition and nested object constraints', () => {
  const record = structuredClone(resolution);
  record.receiptId = 'x'.repeat(64);
  record.lead.family = 'claude';
  record.alternatives[0].disposition = 'pending';
  record.decisions[0].extra = true;
  record.disagreements[0].evidence = [];
  assert.deepEqual(validateSchemaInstance(schema, record).sort(), [
    '$.alternatives[0].disposition: enum',
    '$.decisions[0].extra: additional property',
    '$.disagreements[0].evidence: minItems',
    '$.lead.family: const',
    '$.receiptId: pattern',
  ]);
});

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const template = readFileSync(new URL('../templates/product-intent.yaml', import.meta.url), 'utf8');

function parse(input) {
  const script = 'import json, sys, yaml; print(json.dumps(yaml.safe_load(sys.stdin)))';
  return JSON.parse(execFileSync('python3', ['-B', '-c', script], { input, encoding: 'utf8' }));
}

test('blank intent collections are iterable and free of sample data', () => {
  const draft = parse(template);
  for (const key of ['target_users', 'competitors', 'non_goals', 'assumptions', 'seed_keywords']) {
    assert.deepEqual(draft[key], [], key);
  }
  assert.deepEqual(draft.pricing.paid_tiers, []);
  assert.deepEqual(draft.pricing.donation_presets, []);
  assert.deepEqual(draft.stack_overrides, {});
});

test('a domain alone leaves pricing, classification and confidence undecided', () => {
  const draft = parse(template.replace('domain: ""', 'domain: "example.org"'));
  assert.equal(draft.domain, 'example.org');
  assert.equal(draft.pricing.free_tier, null);
  assert.equal(draft.inferred_product_type, '');
  assert.equal(draft.inference_confidence, '');
});

test('a populated brief preserves evidence, unresolved gaps and explicit pricing decisions', () => {
  const populated = template
    .replace('evidence_ids: []', 'evidence_ids: ["brief-01", "services-02"]')
    .replace('unresolved_gaps: []', 'unresolved_gaps: ["Who approves pricing?"]');
  for (const choice of [false, true]) {
    const draft = parse(populated.replace('free_tier: null', 'free_tier: ' + choice));
    assert.deepEqual(draft.evidence_ids, ['brief-01', 'services-02']);
    assert.deepEqual(draft.unresolved_gaps, ['Who approves pricing?']);
    assert.equal(draft.pricing.free_tier, choice);
  }
});

test('replacing empty collections with their block examples produces structured entries', () => {
  const edited = template.replace(
    /^( *)(\w+): (?:\[\]|\{\})\n((?:\1  # .+\n)+)/gm,
    (_, indent, key, example) => indent + key + ':\n' + example.replace(/^( +)# /gm, '$1'),
  );
  const draft = parse(edited);
  assert.equal(new URL(draft.competitors[0].url).hostname, 'example.com');
  assert.equal(typeof draft.pricing.paid_tiers[0].price, 'string');
  assert.ok(draft.pricing.paid_tiers[0].features.length);
  assert.equal(draft.assumptions[0].confidence, 'low');
  assert.ok(draft.assumptions[0].validation_method);
  assert.equal(draft.stack_overrides.db, 'neon');
});

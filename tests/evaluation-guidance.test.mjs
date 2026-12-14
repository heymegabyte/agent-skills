import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire, stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const docs = ['07-quality-and-verification/llm-evals.md', 'rules/evals.md', 'commands/run-evals.md'].map(read);
const fixtures = JSON.parse(read('template/evals/golden-test.json'));
const [hero, brief, age] = fixtures;
const heroCopy = JSON.stringify({ headline: 'Schedule volunteers in 20 minutes', subhead: 'Cut planning from 4 hours.', cta: 'Start planning' });
const summary = 'In Q1 2026 Newark raised $142,000, with $87,500 from the March 12 gala and $54,500 from 340 gifts averaging $160. Construction may start June 30, 2026.';
const answer = 'Volunteers must be at least 16 years old.';

async function load() {
  const source = docs[0].split('```typescript\n')[1].split('\n```')[0];
  const zod = createRequire(import.meta.url).resolve('zod/v4');
  const code = stripTypeScriptTypes(source).replace("'zod/v4'", JSON.stringify(pathToFileURL(zod).href));
  return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
}

function review(item, output, value = 5) {
  return { caseId: item.id, output, scores: Object.fromEntries(Object.keys(item.scoring_rubric).map(k => [k, value])) };
}

test('guides agree on the real offline command and separate scoring contract', () => {
  for (const doc of docs) {
    assert.match(doc, /python3 bin\/eval-skill-router\.py/);
    assert.match(doc, /0–5/);
    assert.match(doc, /tools\/evals\/results/);
    assert.doesNotMatch(doc, /pnpm evals|tools\/evals\/runs|callModel not bound|validate-manifests\.yml/);
  }
  for (const item of fixtures) if (item.expected.regex) new RegExp(item.expected.regex, 'u');
});

test('all template cases pass known outputs, reject absent results and duplicate IDs', async () => {
  const { gradeSuite } = await load();
  const samples = [review(hero, heroCopy), review(brief, summary), review(age, answer)];
  assert.deepEqual(gradeSuite(fixtures, samples.reverse()).map(r => r.verdict), ['PASS', 'PASS', 'PASS']);
  assert.throws(() => gradeSuite([], []));
  assert.throws(() => gradeSuite([hero, hero], [samples[2]]));
  assert.throws(() => gradeSuite([age], [samples[0], samples[0]]));
  assert.throws(() => gradeSuite([brief], []));
  assert.throws(() => gradeSuite([brief], [samples[0]]));
});

test('deterministic failures stop before review and prevent a passing composite', async () => {
  const { gradeSuite } = await load();
  for (const [item, output] of [
    [hero, '20 minutes'], [hero, '{"headline":"20 minutes"}'],
    [brief, summary.replace('$160', 'a lot')], [brief, summary + ' One more.'],
    [age, 'You must be 160.'], [age, 'Volunteers must be at least 17 years old.'],
  ]) {
    const [result] = gradeSuite([item], [{ caseId: item.id, output }]);
    assert.equal(result.verdict, 'FAIL');
    assert.equal(result.composite, null);
  }
});

test('strict score keys, bounded values, numeric thresholds and no self-reported average', async () => {
  const { gradeSuite, regression } = await load();
  const sample = review(age, answer);
  const run = (fields, item = age) => gradeSuite([item], [{ ...sample, ...fields }])[0];
  for (const scores of [{}, { extra: 5, ...sample.scores }, { ...sample.scores, completeness: NaN },
    { ...sample.scores, completeness: 6 }, { ...sample.scores, completeness: '5' }]) {
    assert.throws(() => run({ scores }));
  }
  assert.throws(() => run({ composite: 5 }));
  assert.throws(() => run({}, { ...age, expected: { misspelled: true } }));
  assert.throws(() => run({}, { ...age, scoring_rubric: {} }));
  assert.throws(() => run({}, { ...age, thresholds: { ...age.thresholds, composite_min: 6 } }));
  assert.equal(run({ scores: { ...sample.scores, completeness: 3 } }).verdict, 'FAIL');
  assert.equal(run({ scores: review(age, answer, 4).scores }).verdict, 'FAIL');
  assert.equal(regression(4.5, 5), false);
  assert.equal(regression(4.49, 5), true);
  assert.throws(() => regression(5, NaN));
});

test('embedding pair requires two finite nonzero vectors of identical shape', async () => {
  const { cosine } = await load();
  assert.equal(cosine({ data: [[1, 0], [-1, 0]] }), -1);
  for (const data of [[], [[1]], [[1], [1, 2]], [[0], [1]], [[NaN], [1]], [{ values: [1] }, { values: [1] }]]) {
    assert.throws(() => cosine({ data }));
  }
});

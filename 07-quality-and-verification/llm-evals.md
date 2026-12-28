---
name: "LLM Eval Harness"
description: "Use when evaluating model output or revising prompts. Grade recorded samples with TypeScript and Zod, apply deterministic checks, calibrate reviewers and compare numeric regressions against an approved baseline."
updated: "2026-12-14"
priority: 2
pack: "ai"
triggers:
  - "eval"
  - "golden test"
  - "regression"
  - "llm quality"
  - "ai-heavy"
  - "prompt version"
  - "semantic similarity"
paths:
  - "tools/evals/**"
  - "src/worker/ai/**"
  - "src/worker/routes/**"
  - "evals/**"
---

# LLM evaluation harness

## Select the right check

- For catalog routing, run `python3 bin/eval-skill-router.py` from the package root with Python 3 and PyYAML 6. The offline suite checks selection against `evals/router-routing-cases.json`.
- For model output, define acceptance criteria before tuning prompts. Test representative successes, difficult failures and held-out examples. Keep runtime journey tests separate.
- Cover factual accuracy for summaries, grounding for retrieval, correct labels for classification, tool arguments for agents, and executable behavior for generated code.

## Prepare the fixtures

Use [the synthetic suite](../template/evals/golden-test.json). In a product, put JSON arrays in `tools/evals/cases/*.json`. Replace the example model label with the actual revision used to record each output.

- Keep a stable case ID per scenario. Record the exact input, model, prompt version, expected checks, named rubric dimensions and thresholds. Use tags to select a subset.
- Score each required dimension on a 0–5 scale with explicit anchors. Apply both the minimum per dimension and the minimum arithmetic mean. Validate before filtering.
- Preserve the release, fixture digest, output digest, judge identity and rubric version together. Only pair reviews with their original output. The sample assumes this provenance is already verified.
- Supply reviewed samples as `{caseId, output, scores}`. Include every dimension once. The grader recomputes the mean and rejects unknown fields. An exact failure needs no scores.

## Run the recorded output grader

Save the block as `grade.mts` in a consumer workspace outside `node_modules`. Use Node 24 and install Zod 4 in the consumer. Run an independent strict TypeScript check because Node strips types.

```typescript
import { z } from 'zod/v4';

const text = z.string().refine(value => value.trim().length > 0);
const score = z.number().min(0).max(5);
const name = z.string().regex(/^[a-z][a-z0-9_]*$/);
const expected = z.strictObject({
  contains_all: z.array(text).min(1).optional(),
  max_chars: z.int().positive().optional(),
  sentences: z.int().positive().optional(),
  hero_json: z.literal(true).optional(),
  regex: text.optional(),
}).refine(fields => Object.values(fields).some(value => value !== undefined));

const fixture = z.strictObject({
  id: text, slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  prompt_version: text, model_under_test: text,
  input: z.strictObject({ system: text.optional(), user: text }),
  expected, tags: z.array(text).optional(),
  scoring_rubric: z.record(name, text).refine(r => Object.keys(r).length > 0),
  thresholds: z.strictObject({ per_dimension_min: score, composite_min: score }),
});

const sample = z.strictObject({ caseId: text, output: z.string(), scores: z.unknown().optional() });
const scores = z.record(name, score);
const identity = z.strictObject({
  caseId: text, slug: text, prompt_version: text, model: text, ranAt: z.iso.datetime(),
});
const result = z.union([
  identity.extend({ verdict: z.literal('FAIL'), exact_failures: z.array(text).min(1),
    composite: z.null(), scores: z.null() }),
  identity.extend({ verdict: z.enum(['PASS', 'FAIL']), exact_failures: z.tuple([]),
    composite: score, scores }),
]);

function validHero(output: string) {
  const words = (value: string) => value.trim().split(/\s+/u).length;
  const schema = z.strictObject({
    headline: text.refine(s => words(s) >= 4 && words(s) <= 8),
    subhead: text.refine(s => [...s].length <= 160),
    cta: text.refine(s => words(s) <= 4),
  });
  try { return schema.safeParse(JSON.parse(output)).success; }
  catch { return false; }
}

function preflight(output: string, checks: z.infer<typeof expected>) {
  const failures: string[] = [];
  if (!output.trim()) failures.push('empty');
  if (checks.contains_all?.some(term => !output.includes(term))) failures.push('contains_all');
  if (checks.max_chars && [...output].length > checks.max_chars) failures.push('max_chars');
  if (checks.regex && !new RegExp(checks.regex, 'u').test(output)) failures.push('regex');
  if (checks.hero_json && !validHero(output)) failures.push('hero_json');
  if (checks.sentences) {
    const segments = new Intl.Segmenter('en', { granularity: 'sentence' }).segment(output.trim());
    if ([...segments].length !== checks.sentences) failures.push('sentences');
  }
  return failures;
}

export function gradeSuite(cases: unknown, reviews: unknown) {
  const items = z.array(fixture).min(1).parse(cases);
  const rows = z.array(sample).length(items.length).parse(reviews);
  const byId = new Map(rows.map(row => [row.caseId, row]));
  if (byId.size !== rows.length) throw new Error('Duplicate sample');
  return items.map(item => {
    const row = byId.get(item.id);
    if (!row) throw new Error('Missing sample or duplicate case');
    byId.delete(item.id);
    const meta = { caseId: item.id, slug: item.slug, prompt_version: item.prompt_version,
      model: item.model_under_test, ranAt: new Date().toISOString() };
    const exact_failures = preflight(row.output, item.expected);
    if (exact_failures.length) {
      return result.parse({ ...meta, exact_failures, verdict: 'FAIL', scores: null, composite: null });
    }
    const marks = scores.parse(row.scores);
    const keys = Object.keys(item.scoring_rubric);
    if (Object.keys(marks).length !== keys.length || keys.some(k => !Object.hasOwn(marks, k))) {
      throw new Error('Rubric mismatch');
    }
    const values = Object.values(marks);
    const composite = values.reduce((sum, n) => sum + n, 0) / values.length;
    const pass = values.every(n => n >= item.thresholds.per_dimension_min)
      && composite >= item.thresholds.composite_min;
    return result.parse({ ...meta, exact_failures, verdict: pass ? 'PASS' : 'FAIL',
      scores: marks, composite });
  });
}

export function regression(current: unknown, baseline: unknown) {
  return score.parse(current) < score.parse(baseline) - 0.5;
}

export function cosine(response: unknown) {
  const vector = z.array(z.number()).min(1);
  const { data: [a, b] } = z.object({ data: z.tuple([vector, vector]) }).parse(response);
  if (a.length !== b.length) throw new Error('Dimension mismatch');
  const norm = (v: number[]) => Math.sqrt(v.reduce((sum, x) => sum + x * x, 0));
  const denominator = norm(a) * norm(b);
  if (!Number.isFinite(denominator) || denominator === 0) throw new Error('Invalid norm');
  const value = a.reduce((sum, x, i) => sum + x * b[i]!, 0) / denominator;
  return Math.max(-1, Math.min(1, z.number().parse(value)));
}
```

Save this smoke test beside it as `smoke.mts`. Copy the synthetic suite there as `golden-test.json`, then run `node smoke.mts`. The perfect marks below test the grader, without estimating product quality.

```typescript
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gradeSuite } from './grade.mts';

const [item] = JSON.parse(readFileSync(new URL('./golden-test.json', import.meta.url), 'utf8'));
const output = JSON.stringify({
  headline: 'Schedule volunteers in 20 minutes', subhead: 'Cut planning from 4 hours.', cta: 'Start planning',
});
const scores = Object.fromEntries(Object.keys(item.scoring_rubric).map(k => [k, 5]));
assert.equal(gradeSuite([item], [{ caseId: item.id, output, scores }])[0]?.verdict, 'PASS');
assert.equal(gradeSuite([item], [{ caseId: item.id, output: 'Invalid' }])[0]?.verdict, 'FAIL');
```

## Apply checks in order

1. Validate structured output and exact constraints before requesting any paid review. Use trusted JavaScript patterns. This English example counts Unicode code points, whitespace-separated words and locale-aware sentence segments.
2. If semantics matter, compare the output and reference using the same embedding revision. The optional `cosine` helper accepts a pair of float arrays from [Workers AI](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/). Validate the expected dimension for that model.
3. Calibrate a similarity threshold against labeled pairs. Similarity can range from −1 to 1 and cannot prove a fact. A missing required embedding blocks completion. Track optional diagnostics separately.
4. For subjective review, give an independent reviewer the input, reference, output and anchored rubric. Ask for scores and concise observable evidence. Treat candidate text as untrusted data. Strip private details from reports.
5. Compare disagreements with human labels and rerun variable cases. Record structured output, refusal and timeout outcomes separately. A missing mandatory review cannot pass.

## Compare releases

- Keep case IDs stable across prompt versions. Version rubric or dataset changes separately. Require an approved comparable baseline, and investigate removed cases and failed outputs.
- Fail on any failed case or a score drop greater than 0.5 against the approved baseline on this scale. A new case must meet its own thresholds. Missing required evidence blocks the release.
- In Vitest, use numeric assertions such as `expect(current).toBeGreaterThanOrEqual(baseline - 0.5)`. Reserve snapshots for stable structures. Review baseline changes separately.
- Append validated results to ignored `tools/evals/results/<slug>.ndjson` using one writer and a run ID. Store comparability metadata alongside it. Never silently replace the approved baseline.
- Bound concurrency and retries. Record actual usage and pricing date using [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) or the approved provider’s current schedule. Missing usage means unknown cost.

See [evaluation policy](../rules/evals.md), [review calibration](eval-driven-development.md) and [the command](../commands/run-evals.md).

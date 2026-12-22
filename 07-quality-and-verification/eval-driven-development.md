---
name: "Eval-Driven Development"
description: "Evaluate model outputs against versioned fixtures, deterministic checks and calibrated review. Verify the scoring rule with known passing and failing examples."
updated: "2026-12-21"
---

# Eval-driven development

## Define the decision

1. Specify the user outcome and failure modes. Include ordinary, edge and previously failing cases. Keep a held-out set for comparing versions.
2. Record fixture ID, input digest, expected result, release, rubric version and threshold. Keep private inputs out of shared evidence.
3. Run deterministic checks first. A passing subjective score cannot override a failed requirement. Mark absent or invalid evidence as incomplete.
4. For judgment calls, use an independent reviewer and require concrete observations tied to the supplied input. Calibrate against human-reviewed examples and investigate disagreements.

## Choose evidence by task

| Task | Direct checks | Review question |
| --- | --- | --- |
| Code | Compile, lint, execute positive and negative cases | Does the design preserve the intended behavior under failure? |
| Copy | Verify factual claims, links and required disclosures | Does the text explain the next action in the audience’s language? |
| Design | Compare matched captures, inspect CSS and exercise controls | Which visible differences impair hierarchy, clarity or brand fidelity? |
| SEO | Check rendered title, canonical, indexing directives and structured data | Does the preview represent the actual page accurately? |

## Score recorded findings

The example evaluates a single review in isolation. Bind it to the expected input before scoring. Run it with Node 24 as an ES module.

```javascript
import assert from 'node:assert/strict';

function classify(review, expectedDigest, minimum = 9) {
  if (!Number.isFinite(minimum) || minimum < 1 || minimum > 10) throw new RangeError('Invalid threshold');
  if (typeof expectedDigest !== 'string' || !expectedDigest.trim() || review?.digest !== expectedDigest ||
      !Number.isFinite(review.score) || review.score < 1 || review.score > 10 ||
      typeof review.evidence !== 'string' || !review.evidence.trim() ||
      !Array.isArray(review.issues)) return 'incomplete';
  return review.score >= minimum && review.issues.length === 0 ? 'pass' : 'fail';
}

const clean = { digest: 'fixture-A', score: 9, evidence: 'The label fits in the header.', issues: [] };
assert.equal(classify(clean, 'fixture-A'), 'pass');
assert.equal(classify({ ...clean, score: 8 }, 'fixture-A'), 'fail');
assert.equal(classify({ ...clean, issues: ['Clipped label'] }, 'fixture-A'), 'fail');
assert.equal(classify(clean, 'fixture-B'), 'incomplete');
assert.equal(classify({ ...clean, score: NaN }, 'fixture-A'), 'incomplete');
assert.equal(classify({ ...clean, digest: ' ' }, ' '), 'incomplete');
assert.equal(classify({ ...clean, digest: 1 }, 1), 'incomplete');
assert.equal(classify(null, 'fixture-A'), 'incomplete');
```

## Visual release checks

- Supply actual approved screenshot files to an image-input reviewer that returns text. A prompt describing an attachment cannot stand in for the file.
- Follow the [visual inspection loop](visual-inspection-loop.md) for all six viewports. Verify capture identity, review schema, score, visible findings and browser assertions separately.
- The example uses normalized review records. Validate the original report and bind its summary and issues to the capture digest before adapting it. Unknown accessibility checks require direct verification.
- Follow [provider policy](../rules/agent-provider-policy.md) for internal reviews. Record usage when available and keep customer inference billing separate.

## Compare and maintain

- Compare the same fixtures under the same rubric. Track per-category failures, incomplete counts and disagreements alongside aggregate scores.
- Rerun variable cases and report the spread. Inspect regressions before accepting a baseline update. Preserve failed examples for subsequent runs.
- Use [evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices) when expanding the suite or calibrating a new reviewer.

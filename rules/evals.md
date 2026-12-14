---
last_reviewed: 2026-12-14
description: "Use when defining AI evaluation criteria, calibrating reviewers or deciding whether output quality meets the release threshold."
superseded_by: null
name: "evals"
priority: 3
pack: "ai"
triggers:
  - "eval"
  - "regression"
paths:
  - "concern:ai-features"
---

# Evals

Define quality criteria BEFORE tuning a prompt or swapping a model. Features that rely on generation, retrieval or tool selection need repeatable cases and explicit release decisions.

## Separate the checks

- Run `python3 bin/eval-skill-router.py` with Python 3 and PyYAML 6 from the catalog root for offline routing assertions.
- Use the [recorded output grader](../07-quality-and-verification/llm-evals.md) and [synthetic cases](../template/evals/golden-test.json) for model behavior.
- Run end-to-end tests for user-visible outcomes. A routing pass alone establishes neither generation quality nor successful delivery.

## Case and result contract

- Record the stable case ID, slug, exact input, expected behavior, model and prompt version. Keep private context in approved storage.
- Write named dimensions with anchored 0–5 scores. Version fixtures, scoring definitions and thresholds independently of prompt changes.
- Use Zod to validate all case, grader and result boundaries. Reject unknown fields, missing dimensions, duplicate cases, invalid numbers and empty runs.
- Require one result per selected case with identity, timestamp, model, version and verdict. A deterministic failure carries reasons and null scores.
- Append results to ignored `tools/evals/results/<slug>.ndjson`. Track run ID, release, input and output digests, rubric revision, evidence and usage separately.

## Choose dimensions by task

- Generated code needs compilation, strict types, validated interfaces, feature-module boundaries and positive and negative behavior tests.
- Interfaces need design system and localization checks, keyboard and assistive technology review, measured performance and browser journeys.
- Operational features need observable outcomes and explicit checks against applicable privacy and deployment requirements.
- Summaries need complete facts and source fidelity. Retrieval needs relevance, grounding and a correct response when information is absent.
- Generated copy needs tone, factual claims and instruction following. Tool use needs correct selection, arguments and verified outcomes.

## Grade in order

1. Run executable deterministic checks first. Stop on hard failures. For semantic comparisons calibrate thresholds against known examples.
2. Give an independent judge an anchored rubric and the relevant reference. Keep candidate content separate from instructions and require structured evidence.
3. Calibrate against periodic human labels. Review disagreements, sample repeated trials and investigate bias before changing thresholds.

## Release decision

- Compute the arithmetic mean locally over exactly the required dimensions. Require the configured minimum for every dimension and the composite.
- Fail on a failed case or a composite drop greater than 0.5 against an approved comparable baseline. Check new cases against absolute thresholds.
- Report missing evidence, invalid fixtures, mandatory provider outages or unavailable required baselines as incomplete. Block release until resolved.
- Use the same versioned criteria for offline checks and permitted production sampling. Report spread and missing counts alongside averages.
- Keep judge usage within the [provider policy](agent-provider-policy.md). Track costs using actual usage. Never infer free service from an example.

# Research to Stack Decision

## Trigger phrases

- "research the best"
- "evaluate X vs Y"
- "make a stack decision"
- "compare options"
- "which should I use"

## When to use

A material technology choice needs comparable evidence and an owner.

## When not to use

A binding project requirement already resolves the question and no exception is requested.

## Full reusable prompt

```text
Prepare a stack decision for the selected repository. State the outcome, decision owner, constraints and target runtime. Include retaining the existing approach. Separate mandatory requirements from preferences.

1. Define the same workload and evaluation criteria for all options before ranking. Include functionality, integration effort, support, accessibility, security, license, performance, operating cost, migration and exit strategy.
2. Check version-specific primary docs, release notes, published packages and maintainer activity. Cite the exact sources with access dates. Distinguish provider claims, independent observations and local measurements.
3. Run comparable isolated trials where authorized. Record versions, inputs, sample size, failures and uncertainty. Popularity is not evidence of compatibility. Keep missing data visible.
4. Eliminate options that fail mandatory constraints. Explain weights and sensitivity to uncertain assumptions. Identify the strongest counterargument and what evidence would change the recommendation.
5. Recommend one approach when supported, otherwise name the smallest unresolved check. Draft a decision record with status, consequences, rollout, rollback and revisit conditions. Do not treat a recommendation as approval to migrate.
```

## Expected outputs

Decision record, criteria matrix, dated sources and reproducible trial results.

## Verification checklist

- [ ] Each viable option was evaluated under comparable conditions.
- [ ] Decision status, uncertainties, owner and reversal plan are explicit.

## Related skills

- `research-to-stack-decision`

## Last updated

2026-12-21

For engineering and audit work, apply the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md). Run independent work concurrently and assign all suitable work to OpenCode with DeepSeek via LiteLLM when it improves delivery time at the required quality. Use Codex, Gemini, or Claude for work that materially benefits from premium capability or independent review.

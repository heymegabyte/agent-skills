# Release Readiness Review

## Trigger phrases

- "is this ready to ship"
- "release readiness"
- "pre-launch review"
- "go/no-go check"
- "check if we can release"

## When to use

An operator needs to decide whether a release candidate satisfies the applicable gates.

## When not to use

A request to publish requires separate delivery authority and verification.

## Full reusable prompt

```text
Review the exact release candidate and destination without deploying, changing flags or approving on someone else's behalf. Identify the revision, artifact, target, owner, release policy and required reviewers.

For each gate report PASS with evidence, FAIL with reproduction, BLOCKED with a missing prerequisite, or N/A with a reason. Use current results for the same candidate. A missing test, unknown result or skipped required check cannot pass.

1. Testing. Verify unit, integration and customer journeys, including negative controls. Check accessibility by keyboard and assistive technology as well as automation. Review visual changes and browser errors.
2. Build. Verify locked dependencies, actual runtime, reproducible build, warnings, source maps, artifact identity, size and performance budgets.
3. Delivery. Verify approvals, single deployment owner, disabled default feature flags, compatible migrations, backups and tested rollback for code, data and external effects. Do not assume a code rollback restores data.
4. Observability. Check health semantics, release identity, alerts, error capture, sanitized logs and privacy controls. Distinguish field metrics from lab measurements.
5. Public content. Verify direct routes, unknown-path behavior, canonical URLs, indexing policy, sitemap, social images and truthful structured data.
6. Security. Verify tenant isolation, denied access, session handling, secrets, rate limits and replay protection with isolated test accounts.
7. Compliance. Record data collection, consent, privacy, license and retention reviews with their owners. Escalate unresolved questions to the responsible authority.

Return NOT READY for any failed or blocked required gate. Otherwise state which pre-release requirements passed. Record post-release verification as pending until the running version and actual customer outcome are observed.
```

## Expected outputs

Candidate | Gate | Result | Evidence | Owner | Remaining action

## Verification checklist

- [ ] Every required gate has a current result or an explicit blocker.
- [ ] The verdict distinguishes readiness, authorization and observed live behavior.

## Related skills

- `quality-and-verification`

## Last updated

2026-12-21

For engineering and audit work, apply the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md). Run independent work concurrently and assign all suitable work to OpenCode with DeepSeek via LiteLLM when it improves delivery time at the required quality. Use Codex, Gemini, or Claude for work that materially benefits from premium capability or independent review.

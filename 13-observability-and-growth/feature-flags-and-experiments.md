---
name: "Feature Flags and Experiments"
description: "Apply the shared Flagship and OpenFeature policy, gate Hono and React consistently, and evaluate controlled experiments without a second release authority."
updated: "2026-12-14"
always-load: false
---

# Feature Flags and Experiments

## Release authority

- Follow [the feature flag rule](../rules/feature-flags.md). Use Cloudflare Flagship through the application's OpenFeature provider. Check the configured binding name and installed provider version.
- Use the shared `@theme.tools/flags` integration where available. For existing D1 registries keep the governance record, audit trail and documented fallback. Verify synchronization before promotion.
- Keep release eligibility independent of analytics consent and availability. Use PostHog for approved measurement. An experiment assignment alone cannot enable a feature.
- Reserve one lowercase snake_case key up to 32 characters. Start with `enabled=0, rollout_percent=0, stage='experimental'`.
- Record a responsible owner, a 240–1200 character description, affected surfaces, off behavior, acceptance, at least one executable E2E spec and at least three ordered smoke steps.
- Verify the row in `/admin/feature-flags`. Keep one audited path for stage changes, overrides, percentages and emergency stops.

## Server evaluation

1. Establish the tenant, identity and ordinary entitlement before evaluating the flag. Use an approved stable targeting key for the unit receiving the rollout.
2. Resolve the effective decision once per request. Request a typed boolean with a false default and inspect evaluation details for provider errors.
3. A resolved false is authoritative. Use the documented D1 fallback only on an eligible miss. Never treat false or an arbitrary provider error as a reason to enable from stale state.
4. Apply a confirmed emergency stop before overrides. With no reliable decision or stop state, return the disabled result.
5. Guard the Hono handler before reads or side effects. For an unavailable feature return the project-standard 404 and omit the UI. Keep ordinary permission checks independent.

## React rendering

Use the project hook with the same evaluated identity and initial state as the server. The following helper consumes the resolved boolean and the emergency state for that same flag.

```js
export function mayRender(decision, stopped) {
  return stopped === false && decision === true;
}
```

- Keep disabled and loading states free of gated markup and requests. Avoid a temporary enabled state during hydration.
- On login, logout, tenant changes or admin updates invalidate cached decisions. Discard late responses from the previous identity. Keep personalized results out of shared caches.
- In React clean up listeners on unmount. Avoid recording exposure during render or inside an effect that can repeatedly report the same impression.

## Rollout and recovery

- **Experimental** — default off with approved test overrides. Verify both paths, missing evaluations, role changes, failed lookups and the same key across UI and API.
- **Beta** — restrict the eligible audience, then apply the policy percentage. Confirm the observed split and monitor errors, latency and support signals.
- **Stable** — promote through the admin surface only after the required observation and quality gates. Review a fully rolled-out flag for retirement under local policy.
- **Deprecated** — communicate the replacement, check remaining consumers and follow the sunset procedure before removing the gate.
- **Killswitch** — disable the same flag for everyone. Verify across warm and fresh sessions and multiple locations. Measure propagation through caches before declaring mitigation.
- Record actor, revision, old and new settings, rollout evidence and time. Re-enable only after the incident is resolved and the authorized recovery check passes.

## Controlled experiment

- Register a hypothesis, experiment version, assignment unit, eligibility criteria, allocation, primary outcome, guardrails, conversion window and stopping rule.
- Choose baseline, minimum detectable effect, error budget and power before launch. Account for clustering, multiple comparisons and seasonality. Pick a compatible analysis method.
- Assign a stable variant only within the eligible audience. Keep the release percentage separate from the variant split. Verify that retries and cross-device sign-in preserve the intended unit.
- For a pricing test, compare existing and revised layouts for eligible accounts. Use a verified first payment within the agreed window. Check cancellations and support contacts as guardrails.
- Log assignment separately from actual exposure. Use a deduplication key scoped to experiment version, unit and event. Keep the assignment analysis population independent of later engagement.
- Confirm whether the installed reporting system supports the external assignment contract. If automatic attribution requires a separate flag, use explicit cohort analysis and verify the join.

## Analysis and cleanup

1. Compare observed assignment counts to planned proportions. Investigate sample ratio mismatch, missing events and cross-variant contamination before reading a winner.
2. Analyze complete outcome windows. Report counts, absolute and relative effects, uncertainty and guardrail changes using the planned method.
3. Label post-hoc segments exploratory. Preserve the original decision rule. Document inconclusive and negative results.
4. Remove unused variants after the approved decision. Retain rollback until verified. Archive settings, metric definitions and the release record.

See [conversion metrics](conversion-optimization.md), [measurement setup](analytics-configuration.md) and [the D1 schema](../reference/feature-flags.md).

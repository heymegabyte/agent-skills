---
last_reviewed: 2026-06-29
superseded_by: null
name: "error-budget"
priority: 2
pack: "core"
triggers:
  - "SLO"
  - "SLA"
  - "error budget"
  - "burn rate"
  - "reliability"
  - "availability"
  - "uptime"
  - "99.9"
  - "99.5"
  - "ship stop"
  - "feature freeze"
paths:
  - "src/worker/**"
  - "workers/**"
  - "wrangler.toml"
  - "wrangler.jsonc"
---

# Error Budget

Declare a rolling 30-day objective per route in `manifest.ts`. Define eligible events, successful outcomes, exclusions, data source, minimum sample size and owner. Count failed or late jobs once per logical job.

## SLO selection table

| Route type | Default objective | Equivalent time over 30 days |
| --- | --- | --- |
| Donation or checkout | 99.9% | 43.2 min |
| Authentication and auth webhooks | 99.9% | 43.2 min |
| Internal admin | 99.5% | 3.6 hr |
| Marketing or static | 99.5% | 3.6 hr |
| Background work | 99.0% | 7.2 hr |

The time column applies only to time-based indicators. Request budgets use eligible volume. Document overrides such as a critical health route at 99.9%.

## Burn rate alerting

- Burn rate = observed bad fraction / (1 − objective fraction). At 99.9%, 10,000 eligible requests permit 10 failures. Twenty failures give 2× burn.
- Sustained 1× spends the allowance in 30 days at steady traffic. At 14.4× the equivalent horizon is 50 hours. Actual budget spent depends on event volume.
- Investigate 2× burn. At 5× hold feature promotion for the affected service. At 14.4× over one hour stop promotion and evaluate the latest five minutes for ongoing impact.
- Alert on missing telemetry separately. An empty denominator is unknown. Use independent synthetic probes on low-traffic routes.
- Compare local examples in `reference/error-budget.md` with the deployed metric definitions before use.

## Ship-stop trigger

- Stop feature releases when a route exhausts its rolling budget or crosses the critical hourly threshold. Check severe journey failures immediately even without enough samples.
- Record affected routes, numerator, denominator, window, release, owner and timestamps in the incident log. Enforce the hold in the actual release path.
- Allow authorized reliability repairs. Resume features only after the rolling budget has recovered, burn remains below 1× for 24 hours and the owner verifies recovery.
- Check the deployed guard with allowed and blocked synthetic releases. A configuration field alone cannot establish enforcement.

## Automatic killswitch via feature flags

- Verify the responsible flag and cohort. Use a preauthorized, tested disable action only within that scope. Recheck effective evaluations and persistent effects.
- When attribution is unclear, hold expansion and investigate. Never disable unrelated features or assume a stage label enforces behavior.

## Anti-patterns

- Do not loosen an objective to erase a breach, merge unrelated routes into one successful average or silently drop missing measurements.
- Check error counts, duration, latency and user-visible outcomes independently. Track chronic exhaustion as reliability work.

## Reference

[Google SRE Workbook on alerting](https://sre.google/workbook/alerting-on-slos/) and [example budget policy](https://sre.google/workbook/error-budget-policy/).

## Cross-links

See [[production-observability-default-on]], [[no-staging-doctrine]], [[fail-fast-build-fail-soft-prod]], [[feature-flags]] and [[cost-per-request-accountability]].

---
last_reviewed: 2026-11-11
superseded_by: null
name: "scale-honesty-100x"
priority: 2
pack: "backend"
triggers:
  - "scale"
  - "performance"
  - "load"
---

# Scale-Honesty — Name What Breaks at 100×

Estimate the first constraint at 100× the observed load. Record how you know, the consequence and whether to address it before release.

## The rule

- State the baseline window and peak rate. Scale requests, rows, payloads, concurrent work, fan-out and storage independently before combining plausible peaks.
- If usage is zero or unknown, use explicit scenarios. Identify the least certain assumption and collect the missing measurement.
- Check current CPU, memory, connection and subrequest limits, D1 query budgets, KV hot keys and Durable Object contention.
- Include queue age, retry amplification, downstream quotas and cost. Distinguish a hard failure from higher latency or a larger bill.

## Decision record

- Example forecast. At 20 requests per second and three reads each, 100× traffic implies 6,000 reads per second before caching or retries.
- Compare with measured safe capacity and its safety margin. Use isolated load tests within authorized limits. Never infer capacity from a single request.
- Bound collections with pagination or streaming, cap buffers and concurrency and define overload behavior. Test that degraded results are recognizable.
- Document the first expected failure, owner, metric, alert, mitigation and review date. Revisit after material traffic or plan changes.

See [[cost-per-request-accountability]], [[error-budget]], [[quality-metrics]], [[hardware-aware-programming]] and [[production-observability-default-on]].

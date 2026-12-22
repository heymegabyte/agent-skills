---
last_reviewed: 2026-10-04
superseded_by: null
name: "cost-per-request-accountability"
priority: 2
pack: "core"
triggers:
  - "cost"
  - "billing"
  - "free tier"
  - "D1 reads"
  - "KV ops"
  - "R2 GETs"
  - "napkin math"
  - "cost estimate"
  - "spend"
  - "monthly cost"
paths:
  - "worker/**"
  - "src/worker/**"
  - "wrangler.toml"
  - "inngest/**"
---

# Cost-Per-Request Accountability

Record an explicit cost estimate for each feature before release. Record the plan, currency, region, pricing date, traffic assumptions and uncertainty.

## The rule

- Add cost comments to new background jobs, model calls, queue consumers, cron triggers, hot D1 queries and R2 operations.
- Include units per operation, expected daily volume, billing period, retries, peak load and shared account consumption.
- Keep the internal free-feature target at or below $0.001 per request. Document the approved paid-feature ceiling.
- Flag projected costs above $5 per month in the commit for review. Apply [[autonomous-engineering]] to recurring spend above $20 and check spending authority.

## Provider accounting

- Separate hard limits, free allocations and billable overages. A free-plan limit may reject operations. Check the selected plan before quoting a cost.
- Check [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) for requests, CPU and included usage. Track wall time separately.
- Count [D1](https://developers.cloudflare.com/d1/platform/pricing/) rows scanned and written, including indexes. For [KV](https://developers.cloudflare.com/kv/platform/pricing/) split operation types.

- For [R2](https://developers.cloudflare.com/r2/pricing/) separate storage class, retention, retrieval and operation classes. Check rounding and minimum durations.
- Count [Queues](https://developers.cloudflare.com/queues/platform/pricing/) operations by payload chunks, deliveries, retries and deletes.
- Check [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) requests, duration and storage backend separately.

- Account for [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) model units, paid fallback calls, cache writes and reads, tools and observability.
- For [Inngest](https://www.inngest.com/pricing) verify the plan’s execution units and concurrency. A binding count alone cannot estimate spend.

## Worked estimate

- Illustrative input and output rates of $1 and $5 per million tokens give (800 × 1 + 300 × 5) / 1,000,000 = $0.0023 per summary.
- At 500 summaries per day for 30 days that is $34.50 in model charges before retries, storage and delivery. This exceeds both review thresholds.
- Ten D1 rows read per summary would add 5,000 rows per day. Verify actual rows read from query metadata and pending account usage.
- Calculate the bill twice, with and without the feature. Record the difference and any plan transition required before launch.

## Review before merging

- Review frequent monitoring, synchronous model calls, table scans, uncached object reads on every page and fan-out above 1,000 steps.
- Use the `cost-estimator` agent where available. Supply measured units, baseline traffic and failure scenarios. Verify the assumptions independently.
- Compare the forecast with actual usage after release. Assign an owner, alert threshold and response for unexpected spend.

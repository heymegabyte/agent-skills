# Error budget implementation

Use the thresholds in `rules/error-budget.md`. The examples below use request-based availability for one route at a time.

## Burn rate for one window

- Divide the observed failure fraction by the allowed failure fraction. At 1×, steady traffic at that rate uses the full budget over the objective period.
- Count eligible requests and failures over the same interval. Evaluate the trailing hour and the trailing 30 days independently.
- Treat absent telemetry, incomplete ingestion and zero traffic as unknown. An unknown window cannot prove recovery.

```typescript
export function burnRate(sloPercent: number, failed: number, eligible: number): number | null {
  if (!Number.isFinite(sloPercent) || sloPercent <= 0 || sloPercent >= 100) {
    throw new RangeError('Expected an objective strictly between 0 and 100 percent');
  }
  if (!Number.isSafeInteger(eligible) || !Number.isSafeInteger(failed) || failed < 0 || failed > eligible) {
    throw new RangeError('Invalid window counts');
  }
  return eligible === 0 ? null : (failed / eligible) / ((100 - sloPercent) / 100);
}
```

At 99.9%, 144 failures in 10,000 requests give approximately 14.4×. Compare unrounded values. A request-based allowance does not guarantee a fixed number of downtime minutes.

## PostHog SQL snapshot

Emit one deduplicated server event per eligible request with a normalized route key and a boolean `failed` based on the route contract. Include timeouts from an independent observer when the server cannot emit a completion event. Exclude raw URLs and identifiers.

```sql
SELECT
  properties.route_key AS route,
  count() AS eligible,
  countIf(properties.failed = true) AS failed
FROM events
WHERE event = 'slo_request'
  AND timestamp >= now() - INTERVAL 1 HOUR
  AND timestamp < now()
GROUP BY route
```

- Repeat with `INTERVAL 30 DAY`. For replay, replace both calls to `now()` with one recorded end time.
- Require valid typed properties and reconcile counts with authoritative ingress totals. Missing routes and late samples require investigation. Browser pageviews alone miss API failures.
- Store the window, counts, completeness and objective in D1. A nightly snapshot supports trends. Run fast-burn monitoring frequently enough to act within the hour.

## Ship-stop guard

Use a unique `system_flags.key` and initialize `SHIP_STOP` deliberately. Read the primary from the release guard, using the Worker binding or an authenticated deployment integration.

```typescript
export async function enforceShipStop(db: D1Database): Promise<boolean> {
  const row = await db.prepare("SELECT value FROM system_flags WHERE key = 'SHIP_STOP'")
    .first<{ value: string }>();
  if (row?.value === 'false') return false;
  if (row?.value === 'true') return true;
  throw new Error('Missing or invalid SHIP_STOP state');
}
```

Block ordinary feature deployment with a nonzero exit when the guard returns true or the read fails. Report unknown state separately. A false flag still requires fresh measurements and all other release checks.

## Feature shutdown and recovery

- Investigate at 2× and hold new features for the service at 5×. If either monitored window reaches 14.4×, record an incident and set the ship stop.
- Disable every in-flight flag touching the route with `enabled=0` and `stage='killswitch'`. Verify the server-side `isFlagOn` decision and fallback behavior on the running version.
- Use a tested safe path or disable the operation. Never retry a possibly completed payment as part of fallback.
- During the stop, permit only approved reliability fixes. Require both windows below 1× for 24 hours with complete data before closing the incident and clearing the stop. Review disabled flags separately.

## Route manifest example

```typescript
export const manifest = {
  featureSlug: 'checkout',
  routes: ['/api/checkout', '/api/checkout/confirm'],
  slo: {
    availabilityPercent: 99.9,
    windowDays: 30,
    warningBurnRate: 2,
    featureHoldBurnRate: 5,
    maxBurnRate: 14.4,
  },
  owner: 'checkout-on-call',
} as const;
```

Replace the example owner with a monitored escalation destination and validate delivery. See [SLO alerts](https://sre.google/workbook/alerting-on-slos/) and [supported aggregations](https://posthog.com/docs/sql/aggregations).

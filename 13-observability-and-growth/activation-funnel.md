---
name: "Activation Funnel"
description: "Measure first value, return visits and payments by mature signup cohort. Includes executable SQLite examples, retry-safe milestones and upgrade prompt controls."
updated: "2026-12-14"
always-load: false
---

# Activation Funnel

Pick one successful action that demonstrates value to the user. Record the definition, eligible population, clock, time window and event version before examining outcomes.

## Choosing activation

- Start with observed user needs. For a publishing tool, a successful first publication is a candidate. Clicking Publish alone cannot establish success.
- Compare all eligible signups, including those who never paid. Check how often the action occurs and whether it precedes later paid use or retention.
- Validate on another cohort. Report association and uncertainty. Test any proposed onboarding change in a separate [controlled experiment](feature-flags-and-experiments.md).

## Funnel contract

| Stage | Evidence | Reporting population |
|---|---|---|
| Acquisition | A permitted marketing view followed by signup within the chosen window | Distinct linkable visitors |
| Signup | First `signup:complete` for the account | Distinct organization and actor pairs |
| Activation | `project_first_published` within 24 hours of signup | Mature signups |
| Return | A new `session_started` after activation and at least 24 hours after signup | Activated pairs |
| Paid | First qualifying `payment_confirmed` after that return | Returning pairs |

- Track acquisition separately when anonymous identities cannot be linked. Report the missing linkage rate. Never infer identity from a shared device.
- Use [the event dictionary](analytics-configuration.md). Keep sign-in, registration and payment distinct. Attribute only verified actor-level outcomes to an actor.
- If billing belongs to a workspace, redesign the funnel around workspaces. Never assign a shared payment to every member.
- A payment before a return belongs in a separate signup-to-paid view. Ordered stages answer a narrower question than total revenue.

## Ordered D1 cohort query

Use an authorized analytical projection named `events` with non-null `org_id`, `actor_id`, `event_name` and `occurred_at` in integer UTC seconds.
Store one event for each true session start. Exclude internal accounts, test traffic and invalid records upstream.
Keep authoritative first-signup history even when raw event retention is shorter.

Bind organization, inclusive signup start, exclusive signup end and observation cutoff as `?1` through `?4`.
The query includes only signups observed for 30 full days. All qualifying follow-up events must occur within those 30 days.

```sql
WITH signups AS (
  SELECT org_id, actor_id, MIN(occurred_at) AS joined
  FROM events
  WHERE org_id = ?1 AND event_name = 'signup:complete'
  GROUP BY org_id, actor_id
  HAVING MIN(occurred_at) >= ?2 AND MIN(occurred_at) < ?3
     AND MIN(occurred_at) + 2592000 <= ?4
), activated AS (
  SELECT s.*, (
    SELECT MIN(e.occurred_at) FROM events AS e
    WHERE e.org_id = s.org_id AND e.actor_id = s.actor_id
      AND e.event_name = 'project_first_published'
      AND e.occurred_at BETWEEN s.joined AND s.joined + 86400
  ) AS published
  FROM signups AS s
), returning_users AS (
  SELECT a.*, (
    SELECT MIN(e.occurred_at) FROM events AS e
    WHERE e.org_id = a.org_id AND e.actor_id = a.actor_id
      AND e.event_name = 'session_started'
      AND e.occurred_at > a.published
      AND e.occurred_at BETWEEN a.joined + 86400 AND a.joined + 2592000
  ) AS came_back
  FROM activated AS a
), outcomes AS (
  SELECT r.*, (
    SELECT MIN(e.occurred_at) FROM events AS e
    WHERE e.org_id = r.org_id AND e.actor_id = r.actor_id
      AND e.event_name = 'payment_confirmed'
      AND e.occurred_at > r.came_back
      AND e.occurred_at <= r.joined + 2592000
  ) AS paid_at
  FROM returning_users AS r
)
SELECT COUNT(*) AS signups, COUNT(published) AS activated,
       COUNT(came_back) AS returned, COUNT(paid_at) AS paid,
       ROUND(100.0 * COUNT(published) / NULLIF(COUNT(*), 0), 2) AS activation_pct
FROM outcomes;
```

- Equal-second events cannot establish strict order. Return and payment use strict ordering. For higher resolution, change all timestamps and interval constants together.
- Check the plan with indexes on `(org_id, event_name, actor_id, occurred_at)`. Measure rows read before running at scale. Materialize first milestones for recurring large reports.
- Verify totals on a small known cohort. Recent signups enter only once their observation window closes. Record the ingestion watermark and rerun after late arrivals.

## Weekly trends and retention

- For a weekly trend replace the final projection with signup-week groups from `outcomes`. Use the signup timestamp for every stage. Suppress partially mature weeks.
- For time to value, compute `(published - joined) / 60.0` per activated pair. Report p50, p90, activated count and total eligible pairs.
- For day-seven retention classify activation at hour 24, then count a qualifying return in hours 168 through 192, excluding the upper bound. Include only mature users in both groups.
- For day 30 require 31 days of observation. Expand the query horizon accordingly. Compare activated and unactivated cohorts with the same cutoff.
- In PostHog choose the same counting unit, event order and conversion window. Extend the report date range to include follow-up events. Reconcile stage-specific windows against the cohort query.

## Onboarding milestones

Use verified completion of the underlying action. Store one milestone per tenant, actor and step. Derive the tenant and actor from trusted request context and validate the step.

```sql
CREATE TABLE onboarding_completions (
  org_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  step TEXT NOT NULL,
  completed_at INTEGER NOT NULL,
  PRIMARY KEY (org_id, actor_id, step)
) STRICT;
```

```sql
INSERT INTO onboarding_completions (org_id, actor_id, step, completed_at)
VALUES (?1, ?2, ?3, ?4)
ON CONFLICT (org_id, actor_id, step) DO NOTHING;
```

- A retry leaves the existing completion intact. Use the inserted row count for local UI feedback. If a notification must survive crashes, persist an outbox entry in the same transaction and deduplicate retries.
- Keep mandatory and optional steps separate. Show a real completion count and the next available action using existing shared components. Preserve progress across sessions.

## Upgrade prompts

- Show a relevant explanation when the user encounters a real limit. Include current usage, pricing, an accessible dismissal and a way to continue existing work.
- Suppress promotional interruptions during essential tasks, after payment errors and before first value. Honor an explicit opt-out independently of cooldown.
- A 48-hour per-trigger cooldown is an example product choice. Enforce eligibility and reserve the display atomically by tenant, actor and trigger to prevent competing tabs.
- Track a confirmed display separately from reservation, dismissal, acceptance and verified payment. Expire abandoned reservations. Do not turn a missing milestone into automatic outreach.

## Dashboard checks

- Show counts, adjacent-stage rates, time to activation, retention and payment outcomes. Mark an empty denominator unavailable.
- Compare the same acquisition method and cohort window. Investigate instrumentation and rollout changes before treating a drop as a product issue.
- Verify payment ownership in [Stripe billing](stripe-billing.md) or [Square payments](square-payments.md) when requested.

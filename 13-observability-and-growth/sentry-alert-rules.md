---
name: "Sentry Alert Rules"
description: "Configure project monitors, verify production Slack routing, and keep release detection active on Cloudflare Workers."
updated: "2026-12-14"
---

# Sentry alert rules

## Establish the signal

Use the configured Sentry host and the application’s project in `megabyte-labs`. Confirm support for [Monitors and Alerts](https://docs.sentry.io/api/monitors/) before migrating legacy rules. Record the numeric organization and project IDs.

- Use the server-side `@sentry/cloudflare` integration through `@theme.tools/telemetry`. Verify the installed `withSentry` wrapper, `sendDefaultPii: false`, scrubbed exceptions, bounded trace sampling and an immutable release ID.
- Check one controlled exception in the expected environment. For Hono, verify that handled exceptions reach Sentry once. Investigate missing events and inbound filters before changing notification rules.
- Exercise Durable Object alarms and WorkerEntrypoint calls separately where used. Check the actual wrapper, captured exceptions and trace continuity for each path.

## Select the notification policy

| Signal | Detection | Operator response |
| --- | --- | --- |
| Error spike | Five-minute error count exceeds five times the comparable window one hour earlier | Check traffic, affected routes and release changes |
| New issue | Connect the project’s issue monitor to a workflow with `first_seen_event` | Triage and assign an owner |
| Unhandled error | Use the event attribute `error.unhandled` in an action filter and verify both handled and unhandled examples | Assess impact and escalate actionable failures |
| Latency | Request-span p95 above 500 ms over ten minutes, recovery at or below 300 ms | Compare sample volume and slow routes |

Treat these as starting thresholds. A count can grow with traffic. Check sparse or zero baselines and pair relative comparisons with a volume check. A window percentile does not establish ten consecutive minute-level breaches.

## Build metric definitions and check the destination

The [monitor API](https://docs.sentry.io/api/monitors/create-a-monitor-for-a-project/) uses seconds. In a change monitor, 500 means five times the earlier value. The [workflow API](https://docs.sentry.io/api/monitors/create-an-alert-for-an-organization/) uses minutes for notification frequency.

Save as `sentry-alerts.mjs`. Supply a span query verified against captured request spans. The example returns monitor fields for review and checks an existing, dedicated production workflow with a single Slack action.

```js
export function metric(kind, query) {
  if (!['spike', 'latency'].includes(kind)) throw Error('Unknown signal');
  const spike = kind === 'spike';
  if (!spike && (typeof query !== 'string' || !query.trim())) throw Error('Missing span scope');
  const source = spike
    ? { dataset: 'events', aggregate: 'count()', eventTypes: ['error'],
        query: '', queryType: 0, timeWindow: 300 }
    : { dataset: 'events_analytics_platform', aggregate: 'p95(span.duration)',
        eventTypes: ['trace_item_span'], query: query.trim(), queryType: 1,
        timeWindow: 600, extrapolationMode: 'unknown' };
  return {
    type: 'metric_issue',
    dataSources: [{ ...source, environment: 'production' }],
    config: spike ? { detectionType: 'percent', comparisonDelta: 3600 } : { detectionType: 'static' },
    conditionGroup: {
      logicType: 'any', actions: [],
      conditions: [
        { type: 'gt', comparison: 500, conditionResult: spike ? 75 : 50 },
        { type: 'lte', comparison: spike ? 500 : 300, conditionResult: 0 },
      ],
    },
  };
}

export async function verifyRoute(target, read) {
  const { org, project, monitor, alert, integration, channel } = target;
  const numeric = id => typeof id === 'string' && /^[1-9][0-9]*$/.test(id);
  if (![org, project, monitor, alert, integration].every(numeric) ||
      typeof channel !== 'string' || !channel.trim()) throw Error('Invalid inventory');
  async function get(path) {
    const res = await read('/api/0/organizations/' + org + '/' + path + '/');
    if (res.status !== 200) throw Error('Readback HTTP ' + res.status);
    return res.json();
  }
  const m = await get('detectors/' + monitor);
  if (m.id !== monitor || m.projectId !== project || m.enabled !== true ||
      !Array.isArray(m.workflowIds) || !m.workflowIds.includes(alert)) throw Error('Monitor drift');
  const a = await get('workflows/' + alert);
  if (a.id !== alert || a.organizationId !== org || a.enabled !== true ||
      a.environment !== 'production' || !Array.isArray(a.detectorIds) ||
      a.detectorIds.length !== 1 || a.detectorIds[0] !== monitor) throw Error('Workflow drift');
  if (!Array.isArray(a.triggers?.actions) || a.triggers.actions.length ||
      !Array.isArray(a.actionFilters)) throw Error('Unexpected workflow shape');
  const [filter] = a.actionFilters;
  if (a.actionFilters.length !== 1 || !Array.isArray(filter.actions) ||
      filter.actions.length !== 1) throw Error('Unexpected actions');
  const [action] = filter.actions;
  if (action.type !== 'slack' || action.status !== 'active' ||
      action.integrationId !== integration || action.config?.targetType !== 'specific' ||
      action.config.targetIdentifier !== channel) throw Error('Slack drift');
  return true;
}
```

## Reconcile on first deployment and later changes

1. Inventory project monitors and organization workflows under `/api/0/organizations/{org}/`. Follow the next cursor while its results flag is true. Stop on partial inventory or ambiguous ownership.
2. Confirm the installed Slack integration and approved channel by ID. Check [available actions](https://docs.sentry.io/api/monitors/list-available-alert-actions/) where supported. Verify that the app can post there.
3. Compare the approved definitions with stored IDs and current state. For a missing metric, supply a unique name and reviewed fields to `POST projects/{project}/detectors/`. Reuse the project’s issue monitor for issue workflows.
4. Connect the returned monitor ID through `detectorIds` on `POST workflows/`. Set the production environment, explicit triggers, action filters and notification frequency. Persist each confirmed ID immediately.
5. Serialize changes per project. Skip unchanged resources. Review drift before updating tracked IDs. After a timeout or rate limit, reconcile inventory before retrying a write.
6. Call `verifyRoute(target, read)` with decimal ID strings and the Slack channel ID. Provide a bounded GET adapter returning a Response from the configured Sentry origin. Validate the trigger, filters and metric configuration separately.
7. Confirm a controlled notification, receipt in the intended channel, and recovery where configured. Record the project, rule IDs, release, timestamp and owner. Routing readback alone cannot prove delivery.

## Rollout and retirement

- Keep alerts active while deploying, purging changed assets and verifying production. Correlate signals with release IDs and pause the rollout when user impact rises.
- If a specific noisy rule needs an approved maintenance exception, record its scope, expiry, alternate monitor and owner. Verify restoration.
- On retirement, review dependencies and detach only owned workflows. Preserve shared monitors and unrelated rules. Confirm the remaining routes still deliver.

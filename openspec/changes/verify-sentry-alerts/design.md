# Check the monitor and its notification path

The earlier recipe posted every rule on each deployment, assumed the first integration was correct and ignored failed responses. Replace this with explicit monitor fields and a repeatable check of the two stored IDs. Keep Slack delivery and signal verification as independent acceptance steps.

## Section research

### 13-observability-and-growth/sentry-alert-rules.md

- Lines 1–12. Check the installed API generation, project and release identity. [alerts](https://docs.sentry.io/api/monitors/), [cf](https://developers.cloudflare.com/workers/runtime-apis/bindings/version-metadata/), [release](https://docs.sentry.io/api/releases/).
- Lines 13–16. Use server-side wrappers and confirm actual trace behavior on each entry point. [sdk](https://raw.githubusercontent.com/getsentry/sentry-javascript/develop/packages/cloudflare/src/index.ts), [worker](https://raw.githubusercontent.com/getsentry/sentry-javascript/develop/packages/cloudflare/src/withSentry.ts), [alarm](https://raw.githubusercontent.com/getsentry/sentry-javascript/develop/packages/cloudflare/src/durableobject.ts), [duration](https://developers.cloudflare.com/workers/observability/traces/).
- Lines 17–26. Distinguish count spikes, new issues, unhandled events and request latency. [sre](https://sre.google/sre-book/monitoring-distributed-systems/), [provision](https://docs.sentry.io/api/monitors/create-a-monitor-for-a-project/), [create](https://docs.sentry.io/api/monitors/create-an-alert-for-an-organization/).
- Lines 27–34. Keep monitor measurement windows separate from alert frequency. [provision](https://docs.sentry.io/api/monitors/create-a-monitor-for-a-project/), [create](https://docs.sentry.io/api/monitors/create-an-alert-for-an-organization/).
- Lines 35–44. Apply the documented datasets, event types and time windows. [provision](https://docs.sentry.io/api/monitors/create-a-monitor-for-a-project/).
- Lines 45–58. Use a percent comparison for counts and static recovery for duration. [provision](https://docs.sentry.io/api/monitors/create-a-monitor-for-a-project/), [monitor](https://docs.sentry.io/api/monitors/fetch-a-monitor/).
- Lines 59–68. Read the exact monitor and workflow by ID and check HTTP status. [monitor](https://docs.sentry.io/api/monitors/fetch-a-monitor/), [fetch](https://docs.sentry.io/api/monitors/fetch-an-alert/), [status](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 69–77. Validate project, environment, enabled state and reciprocal links. [monitor](https://docs.sentry.io/api/monitors/fetch-a-monitor/), [fetch](https://docs.sentry.io/api/monitors/fetch-an-alert/).
- Lines 78–87. Reject extra actions and check the actual integration and channel IDs. [fetch](https://docs.sentry.io/api/monitors/fetch-an-alert/), [action](https://docs.sentry.io/api/monitors/list-available-alert-actions/).
- Lines 88–91. Inventory paginated records and review the approved integration and monitor fields. [list](https://docs.sentry.io/api/monitors/fetch-alerts/), [monitors](https://docs.sentry.io/api/monitors/fetch-an-organizations-monitors/), [paginate](https://docs.sentry.io/api/pagination/), [action](https://docs.sentry.io/api/monitors/list-available-alert-actions/), [provision](https://docs.sentry.io/api/monitors/create-a-monitor-for-a-project/).
- Lines 92–98. Persist IDs, reconcile ambiguous results and verify actual notification delivery. [create](https://docs.sentry.io/api/monitors/create-an-alert-for-an-organization/), [change](https://docs.sentry.io/api/monitors/update-an-alert-by-id/), [rate](https://docs.sentry.io/api/ratelimits/), [fetch](https://docs.sentry.io/api/monitors/fetch-an-alert/), [sre](https://sre.google/sre-book/monitoring-distributed-systems/).
- Lines 99–103. Observe the deployment, scope exceptions and retain unrelated resources during retirement. [rollout](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/gradual-deployments/), [release](https://docs.sentry.io/api/releases/), [delete](https://docs.sentry.io/api/monitors/delete-an-alert/), [sre](https://sre.google/sre-book/monitoring-distributed-systems/).

### tests/sentry-alerts.test.mjs

- Lines 1–12. Extract and load the shipped module. [node](https://nodejs.org/api/test.html).
- Lines 13–25. Validate the five-minute error count against an hour-earlier window. [provision](https://docs.sentry.io/api/monitors/create-a-monitor-for-a-project/).
- Lines 26–39. Test the required span query, threshold and recovery. [provision](https://docs.sentry.io/api/monitors/create-a-monitor-for-a-project/).
- Lines 40–64. Use synthetic project, workflow and action readback shapes. [fetch](https://docs.sentry.io/api/monitors/fetch-an-alert/), [monitor](https://docs.sentry.io/api/monitors/fetch-a-monitor/).
- Lines 65–78. Repeat reads using exact organization and resource paths. [fetch](https://docs.sentry.io/api/monitors/fetch-an-alert/), [monitor](https://docs.sentry.io/api/monitors/fetch-a-monitor/), [node](https://nodejs.org/api/test.html).
- Lines 79–105. Test stale links, extra destinations, inactive actions and mismatched scope. [monitor](https://docs.sentry.io/api/monitors/fetch-a-monitor/), [fetch](https://docs.sentry.io/api/monitors/fetch-an-alert/), [action](https://docs.sentry.io/api/monitors/list-available-alert-actions/).
- Lines 106–110. Reject rate limits and unreadable responses. [rate](https://docs.sentry.io/api/ratelimits/), [status](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok), [node](https://nodejs.org/api/test.html).

## External boundary

Local Node fixtures exercise the exact guide example. The tests do not establish support on a particular Sentry installation, SDK instrumentation, measured latency, alert evaluation or delivery to Slack.

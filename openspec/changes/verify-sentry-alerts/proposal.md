# Verify the Sentry alert destination

## Why

The previous example created duplicate alerts, guessed Slack workspace identity and ignored HTTP failures. Deployment muted unrelated notifications, including potential regressions.

## What changes

Use explicit monitor windows, reviewed notification destinations and repeatable readback by ID. Preserve monitoring through rollout.

## Impact

This change covers the Sentry guide and offline tests. It changes no hosted settings.

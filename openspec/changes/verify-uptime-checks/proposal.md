# Report dependency and monitor failures

## Why

The Worker reported R2 exceptions as healthy, treated missing records as success and could wait indefinitely. Scheduled checks accepted stale pages and lost transport failures.

## What changes

Use explicit dependency sentinels and per-probe deadlines. Require fresh release evidence and send each scheduled result to the incident pipeline.

## Impact

The reference and offline tests cover the Worker response, monitor and queue boundary. Live provider configuration remains external.

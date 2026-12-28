## Why

A missing cron measurement becomes one second. Invalid attempt counts and model timings can turn into null JSON fields. Some offline checks pass when the values they describe are wrong.

## What Changes

- Validate retry and usage inputs before calculating results. Preserve ambiguous delivery handling.
- Include measured cron durations only for completed runs and verify the observations the offline report describes.
- Exercise real builders with isolated negative controls and no network clients.

## Impact

The affected surface is the shared telemetry builder and its tests. Callers must supply valid measurements. Missing durations remain absent. No collector configuration changes.

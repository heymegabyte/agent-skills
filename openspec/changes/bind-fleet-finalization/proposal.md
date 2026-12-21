## Why

The fallback finalizer trusts any saved summary, including prior successes left beside an interrupted run. A corrupt record or timestamp can stop recovery. The checkout-free path copies job status despite lacking execution evidence.

## What Changes

- Bind saved output to the requested repository, run, attempt and shared revision.
- Rebuild missing or inconsistent summaries and retain displaced records outside the upload list.
- Require a terminal result backed by publication evidence before presenting success.

## Capabilities

### New Capabilities

- `bind-fleet-finalization` defines interrupted job reporting.

## Impact

Only fallback reporting and its offline tests change. The manual dispatch gate and read-only permissions remain in force.

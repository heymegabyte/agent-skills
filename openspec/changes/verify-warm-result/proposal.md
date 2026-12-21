## Why

The warm command trusts HTTP 200 even when the response is malformed. A false stamp then suppresses future attempts.

## What Changes

- Verify completion choices and usage before reporting success or saving a timestamp.
- Keep optional warm failures independent from the actual OpenCode run.

## Capabilities

### New Capabilities

- `verify-warm-result` covers validation and local stamp state.

## Impact

Only the local routing script and synthetic tests change.

## Why

The validation runner starts Git outside its deadline, waits synchronously for children that can ignore termination and reports success even when installed targets lack evidence. The generic command also demands new work on every pass.

## What Changes

- Bound the whole check sequence, verify its revision and distinguish repository results from installed coverage.
- Align the command and rule on finite runs, progress and authority over scheduled work.

## Capabilities

### New Capabilities

- `bound-final-validation` covers validation shutdown and accurate loop reporting.

## Impact

The CLI keeps the existing eleven checks. Invalid timeouts, changing revisions and incomplete repository reports fail closed. No scheduler or provider configuration changes.

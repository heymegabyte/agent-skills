# Verify prompt hydration evidence

## Why

All 14 existing tests passed eight independently altered behaviors. The suite also left 14 fixture directories behind each time.

## What Changes

- Track each fixture through teardown and use the actual hydration result types.
- Check evidence identity, scope, timestamps, progress boundaries and immutable state.
- Verify the single-provider receipt, catalog selection and focused reproduction.

## Impact

Only the offline test suite and its change documentation change. All provider output comes from synthetic callbacks.

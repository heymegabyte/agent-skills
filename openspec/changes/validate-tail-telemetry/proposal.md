## Why

The Tail Worker template emits a row even for unrelated logs. Its type assertions allow arbitrary values into analytics columns and numeric coercion can turn malformed data into bogus measures. A bad entry can also interrupt the batch.

## What Changes

- Validate structured log records and require an explicit project identifier.
- Preserve the existing column order and pick the first valid summary per invocation trace.
- Respect the Analytics Engine invocation limit and test the actual handler with an in-memory binding.

## Capabilities

### New Capabilities

- `validate-tail-telemetry` describes the boundary between producer logs and analytics writes.

## Impact

The template drops malformed and unlabelled summaries. Existing installations must adopt the template and verify their producer labels before deployment.

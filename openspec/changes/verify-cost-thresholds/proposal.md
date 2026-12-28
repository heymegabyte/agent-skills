## Why

The fixed workload estimator compares a rounded percentage with the requested target.
Near misses can pass. Invalid counts, discounts and nonfinite inputs can produce misleading
reports or tracebacks. A truncated output sample also overstates what the gateway measured.

## What Changes

- Use exact arithmetic for the threshold and round only displayed estimates.
- Validate price and workload documents, preserve inputs and publish reports atomically.
- Keep the dated gateway scenario reproducible and identify excluded costs.

## Impact

High priority for trustworthy cost reporting. Scope covers the offline calculator, two price
fixtures and its Python tests. No metering calls, paid trials or live model changes.

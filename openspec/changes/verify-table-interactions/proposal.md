# Verify table interactions

## Why

A page checkbox with an unclear scope can include unintended rows in a bulk action. A cursor using only the timestamp can skip equal values at page boundaries. Both affect the correctness of user-visible results.

## What changes

Prioritize page-scoped selection and deterministic sequential paging. Document sort, query reset, export, print and accessible feedback in the existing guide. Execute both examples with local Node fixtures.

## Impact

The guide and tests depend on the existing shared adapter contract and Node 24. No package or service changes are needed.

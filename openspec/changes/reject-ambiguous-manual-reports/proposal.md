## Why

A manual report can contain two outcomes for the same field. Keeping only the last value can hide a failure.
Numeric rounding can also make fractional counts appear consistent with the result rows.

## What changes

- Decode the original report once and reject duplicate names, invalid JSON constants and noninteger counters.
- Preserve manual dispatch, read-only permissions, checkout binding, scanner outcomes and producer exit status.

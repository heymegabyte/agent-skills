## Why

The Theme Tools adapter presented targets as verified readiness and treated missing usage as zero. The advertised historical query could return only the latest facts or the entire log. Concurrent writers could discard accepted updates.

## What Changes

- Separate templates and estimates from measurements. Preserve prompt whitespace and reject invalid measurements.
- Retain the existing JSON ledger with serialized writers, unique IDs, atomic replacement and two time filters.

## Impact

Applies to the built-in Theme Tools stdio adapter. The adapter makes no remote delivery claims. Legacy facts remain readable. Prompt digests can change when callers used leading or trailing whitespace.

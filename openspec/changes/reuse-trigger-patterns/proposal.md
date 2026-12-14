## Why

The real 62-case gate timed out under host contention. Scanning 1,126 distinct phrases per prompt repeatedly rebuilds the same escaped expressions.

## What Changes

Reuse compiled patterns by normalized phrase in a bounded process-local cache. Keep the original check timeout.

## Impact

No prompt content, match result or catalog snapshot is cached.

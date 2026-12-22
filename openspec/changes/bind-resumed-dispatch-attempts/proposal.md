## Why

A delayed completion from the same worker can satisfy a later assignment because the dispatch ID remains stable across retries. A resume clock behind a persisted completion can also reuse evidence from the future.

## What Changes

Require the attempt number on retry completions, reject stale execution clocks, and exercise the boundary through durable recovery. Verify that the crash fixture contains exactly the cases the tests execute.

## Impact

The persisted run schema stays unchanged. First attempts retain the existing call shape. A caller completing a retry must send the attempt from its assignment.

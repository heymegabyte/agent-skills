## Why

Whitespace evidence can mark a task successful before persistence rejects the state.
The writer flushes snapshot contents before renaming but leaves the directory entry unflushed.

## What Changes

Reject blank evidence before creating a checkpoint and verify that task evidence appears in the run.
Flush the containing directory after publication on supported hosts and allow an identical save to retry that flush.

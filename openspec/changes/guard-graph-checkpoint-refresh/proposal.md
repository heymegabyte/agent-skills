## Why

An expired request and a lease released during coverage lookup both reached the index update callback. A final checkpoint write check cannot prevent an earlier graph mutation.

## What Changes

- Validate checkpoint metadata and time limits before graph work.
- Preserve the original request across asynchronous callbacks.
- Check the durable state digest and deadline before each graph call and retain the guarded checkpoint write.

## Impact

Invalid or stale requests stop before the next graph operation. Valid requests retain the earlier of the context and writer deadlines.

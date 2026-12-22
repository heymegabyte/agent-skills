## Why

Two cache rules disagree about warm-up, thresholds and break-even costs. The reference implies that an API request with a tiny example earns a guaranteed discount. Context guidance assumes every client inherits Claude settings and resumes work automatically.

## What Changes

- Separate subscription sessions from product API examples and document measured cache usage.
- Distinguish client instruction discovery, authentication, ownership and compaction recovery.
- Test the worked calculations, example payload and operational boundaries without live model access.

## Impact

Shared rules, one reference and offline tests. No provider calls, credential changes or billing changes.

# Validate RTK telemetry snapshots before import

## Why

A missing directory can be mistaken for an empty snapshot and consume the one-time migration marker. Invalid UTF-8 can silently change imported data. Slicing a large import before journal retention can leave half of an adjacent gateway pair.

## What Changes

- Validate immutable source directories and private files before opening the destination.
- Apply pair-aware retention to the initial import and the final append.
- Preserve valid empty directories, existing signatures and idempotent retries.

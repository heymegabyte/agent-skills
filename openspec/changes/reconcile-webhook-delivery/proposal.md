## Why

The webhook example acknowledges volatile work, races on duplicates and assumes all providers retry. API guidance also consumes signed bodies too early and exposes fragments of secrets.

## What Changes

- Make durable acceptance, scoped deduplication and recovery explicit in the rules and reference.
- Align validation, error handling, notification, fetch and Hono guidance with provider behavior.

## Impact

Eight routing documents and one implementation reference. No live provider calls or production migrations.

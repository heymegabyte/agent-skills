## Why

An incomplete Cognee response can become a permanent success receipt.
Returning a claim to an old value can revive an earlier approval ID.
The local fallback publisher can append an event to an unrelated hard-linked file or a torn journal.

## What Changes

- Require a confirmed document and dataset before accepting a durable write.
- Bind each replacement to its predecessor and reject stale approvals before dispatch.
- Keep uncertain writes pending and reject ambiguous inputs or unsafe receipt files.
- Require a private, intact journal tail before publishing a fallback.

## Impact

High priority for local memory integrity. Only the memory CLI, its fallback publisher,
their offline tests and this specification change. No real dataset or external service is required.

# Bind controlled release results to the fixture

## Why

A caller can change the repository labels on a controlled scenario while testing the same archive. A missing evidence option value can also discard the requested source-only restriction.

## What Changes

- Verify fixture identities, schema version and required stages before observation.
- Reject incomplete or repeated options before the registry is contacted.
- Keep the original synthetic identifiers and offline consumer checks.

## Impact

Controlled receipts remain scoped to the bundled release rehearsal.

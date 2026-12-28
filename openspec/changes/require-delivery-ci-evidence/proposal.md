# Require successful applicable CI

## Why

A matching commit can carry a failed or pending CI result. Treating that task as delivered can close a requirement prematurely.

## What Changes

- Report a missing `ci` edge when an integrated commit lacks successful applicable checks.
- Preserve explicit non-applicability, the ledger format and CLI validation behavior.

## Impact

Reconciliation consumers must check completion before archiving work.

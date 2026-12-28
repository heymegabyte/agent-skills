# Protect delivery evidence reconciliation

## Why

A task map silently overwrites duplicate observations and drops unknown task IDs. Replacing delivery fields can waive a required release or production observation. Nested invalid data can crash the CLI before it returns a validation report.

## What Changes

- Bind observations to known tasks once per reconciliation and preserve required delivery stages.
- Validate the full candidate before computing completion and preserve the prior ledger on rejection.
- Isolate compiled and reconciled records from subsequent caller edits.

## Impact

Offline compiler and reconciliation consumers retain the existing result shape. Invalid batches return errors, an unchanged ledger and no completion claims.

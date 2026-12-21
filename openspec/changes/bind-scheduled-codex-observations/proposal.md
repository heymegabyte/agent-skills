# Require one coherent scheduled Codex observation

## Why

- The observer combined unrelated traces and never checked that recall used the preview hash. A partial report could receive a verified receipt.
- An indeterminate worker could lose its graph before reconciliation. The disposable fixture needs to preserve uncertain cleanup outcomes.

## What Changes

- Bind native evidence to one session in the reported gateway run. Match tool outputs to calls and require recall of the actual preview.
- Require four explicit successful fixture checks and a complete report. Keep uncertain worker indexes and validate private inputs.

## Impact

- High priority for trustworthy monitoring. Scope is the disposable canary and local regression tests. No new service or production scheduling changes.

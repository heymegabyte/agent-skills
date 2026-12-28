# Verify estate theme receipts

## Why

The estate command rewrites modern manifests with version one, counts unrelated folders, and always claims 52 Paperclip projects and five merged modules. These assertions can misdirect follow-up work.

## What Changes

- Limit discovery to checkout directories and reject empty inventories.
- Preserve valid version two manifests, migrate recognized older inputs and isolate invalid records.
- Count only read-back manifests. Distinguish local blog indexes and proposed modules from real integrations.

## Impact

The CLI accepts an explicit root and returns a failing status for incomplete local runs. The receipt reports only observed or performed work.

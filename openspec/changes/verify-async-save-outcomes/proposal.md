## Why

The note example returns success before persistence, creates fresh keys on retries and restores entire cache snapshots on errors. The fallback examples misclassify outages and can repeat uncertain sends.

## What Changes

- Define durable acceptance, replay and confirmed outcomes for a create-note operation.
- Demonstrate explicit authorization failures and bounded optional degradation.
- Execute published examples with isolated storage and controlled faults.

## Capabilities

### New Capabilities

- `verify-async-save-outcomes` separates local intent, durable work and observable completion.

## Impact

Two rules, two packaged references and offline tests. No deployed handler, database or queue changes.

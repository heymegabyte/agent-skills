## Why

A commit hook can change the staged output, and a configured push can publish annotated tags alongside generated instructions. Both exceed the intended publication.

## What Changes

- Bind the outgoing commit to the staged tree and validated parent.
- Request only the intended branch update and suppress automatic tag following.

## Capabilities

### New Capabilities

- `harden-generated-instruction-push` constrains the generated publication payload.

## Impact

The local publication helper and disposable Git tests change. Workflow triggers and production permissions stay unchanged.

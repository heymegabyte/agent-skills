## Why

Malformed empty readback data can authorize a write. A failed or uncertain submission is durably claimed, yet check-only mode predicts another submission. The same delivery code serves OpenCode and Codex.

## What Changes

- Require unambiguous JSON and valid readback and ingestion outcomes. Reject unusable span identities before collecting credentials.
- Consult the existing private attempts journal without creating state during a preview. Keep claims across unknown outcomes and avoid repeating ingestion.
- Exercise both adapters offline with fake transport, private journals and invalid response controls.

## Impact

High priority for trusted telemetry. No collector installation, remote reads, submissions or secret access are needed for verification. Keep the existing journal and command interfaces.

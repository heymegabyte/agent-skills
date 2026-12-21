## Purpose

Verify OpenCode context tools in an authorized Paperclip run and reconcile uncertain dispatches against the original task and checkout.

## ADDED Requirements

### Requirement: Registered OpenCode context acceptance

The fleet SHALL qualify OpenCode context tooling through a registered Paperclip run with a task-bound checkout, fresh graph evidence and preserved host permissions.

#### Scenario: Successful isolated registered run

- **WHEN** the authorized canary starts through Paperclip with a fresh native session and a matching task checkpoint
- **THEN** the retained run evidence records a successful guarded graph query, a completed Context Mode call and a qualified RTK result with recoverable original bytes
- **AND** the terminal outcome and evidence bind to the same registration, run and checkout

#### Scenario: Dispatch outcome is indeterminate

- **WHEN** the wake response is lost or the observer times out
- **THEN** the observer reconciles the original idempotent dispatch and does not submit a replacement run ID

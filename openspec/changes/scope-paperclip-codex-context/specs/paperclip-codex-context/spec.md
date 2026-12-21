## Purpose

Isolate Codex evidence by Paperclip run and grant graph access only for a current, verified checkpoint and checkout under existing approval controls.

## ADDED Requirements

### Requirement: Run-scoped Codex evidence

Paperclip Codex SHALL start its local evidence server against a private directory bound to the registered run.

#### Scenario: No run identity

- **WHEN** the launcher receives no valid Paperclip run ID
- **THEN** it declines to launch without opening a shared Context Mode state directory

### Requirement: Task-scoped graph admission

A registered Paperclip Codex launch SHALL provide graph access only
after the host validates the current run, the admitted checkpoint and
the resolved execution checkout. The binding SHALL apply only to that
invocation and preserve its existing approval and sandbox controls.

#### Scenario: Correct admission

- **WHEN** the registered adapter launches for a valid, current admission
- **THEN** the invocation can query the matching graph and a completed native tool receipt identifies the same run and checkout

#### Scenario: Invalid admission

- **WHEN** the admission is missing, expired, superseded or for another checkout
- **THEN** the registered invocation receives no graph access

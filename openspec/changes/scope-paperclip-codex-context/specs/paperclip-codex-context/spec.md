## ADDED Requirements

### Requirement: Run-scoped Codex evidence

Paperclip Codex SHALL start its local evidence server against a private directory bound to the registered run.

#### Scenario: No run identity

- **WHEN** the launcher receives no valid Paperclip run ID
- **THEN** it declines to launch without opening a shared Context Mode state directory

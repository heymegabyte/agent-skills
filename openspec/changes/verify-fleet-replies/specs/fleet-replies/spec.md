## Purpose

Accept complete provider replies within memory limits and avoid repeating work when a provider stops after a tool action.

## ADDED Requirements

### Requirement: Complete fleet replies

The fleet CLI SHALL accept a provider reply only after a successful process exit with usable text and no terminal failure.

#### Scenario: Error after partial output

- **WHEN** a provider fails after text or returns only usage or command events
- **THEN** the adapter rejects that attempt without inventing a successful reply

#### Scenario: Long answer

- **WHEN** a provider emits a reply within the configured limit
- **THEN** the consumer receives the complete JSON line and oversized replies are rejected

#### Scenario: Tool execution without confirmation

- **WHEN** an unsuccessful attempt reports a tool action before losing the final reply
- **THEN** the launcher stops automatic fallback to avoid repeating the action

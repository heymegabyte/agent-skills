## Purpose

Keep the package selection guide consistent with supported project defaults and runtime capabilities.

## ADDED Requirements

### Requirement: Current package decisions

The registry SHALL align UI, validation, authentication, observability and payments with the canonical repository rules. It SHALL distinguish approved defaults from installation evidence.

#### Scenario: Choosing a package for a new frontend

- **WHEN** a contributor evaluates a new UI dependency
- **THEN** the registry directs them to the shared React components and existing shared implementations first

### Requirement: Supported voice routing

The registry SHALL flag the obsolete hosted synthesis model and require engine and voice licensing checks for local synthesis.

#### Scenario: Selecting speech synthesis

- **WHEN** a contributor checks the registry for narration
- **THEN** the registry identifies VoiceKit as primary and avoids recommending a retired hosted model

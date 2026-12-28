## Purpose

Define how platform integrations protect authorized state and distinguish documented examples from verified service behavior.

## ADDED Requirements

### Requirement: Platform contracts

The guidance SHALL require scoped authorization and evidence of the intended outcome for each supported integration.

#### Scenario: Model output proposes an edit

- **WHEN** the proposed change lacks required content or approval
- **THEN** the application rejects it before writing

#### Scenario: An integration is unavailable

- **WHEN** a runtime lacks the required binding, isolation or durable state
- **THEN** the operation remains unavailable until a supported path is verified

## Purpose

Require visual captures and behavioral observations for release review, and check the current state before repeating an uncertain action.

## ADDED Requirements

### Requirement: Distinct evidence for appearance and behavior

Operating, build and QA guides SHALL require relevant captures and behavioral evidence for visual acceptance.

#### Scenario: Missing release evidence

- **WHEN** a required screenshot or reviewer is unavailable
- **THEN** the visual gate remains incomplete

#### Scenario: Ambiguous interaction

- **WHEN** a browser action times out without a confirmed outcome
- **THEN** inspect state before retrying and stop if replay could duplicate a side effect

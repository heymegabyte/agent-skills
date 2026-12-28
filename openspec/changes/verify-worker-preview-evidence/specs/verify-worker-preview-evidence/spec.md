## Purpose

Distinguish a successful upload from an available review target.

## ADDED Requirements

### Requirement: Verify review links

The helper SHALL emit a review link only for successful uploads with a consistent HTTPS version destination.

#### Scenario: Disabled URLs

- **WHEN** a successful upload reports only a version ID
- **THEN** upload success remains true and review readiness is false

#### Scenario: Mismatched alias

- **WHEN** an alias targets a different account or Worker
- **THEN** only the verified version URL is offered

#### Scenario: Failed command

- **WHEN** the command fails after writing a URL
- **THEN** the helper withholds review links and raw command diagnostics

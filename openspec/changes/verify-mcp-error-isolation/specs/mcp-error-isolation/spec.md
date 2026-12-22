## Purpose

Protect the public error contract in offline evaluations.

## ADDED Requirements

### Requirement: Inspect all returned error data

The scorer SHALL reject upstream diagnostic markers or extra response fields in reviewed HTTP failures.

#### Scenario: Correct public message with a private sibling

- **WHEN** a handler also emits upstream data through metadata or structured content
- **THEN** the evaluation fails even if the expected public text matches

### Requirement: Retain failure coverage

Every reviewed variant SHALL exercise a throttled read and a distinct failed read with synthetic diagnostic text.

#### Scenario: Lost rate limit coverage

- **WHEN** a suite keeps its size but replaces the throttled read with another missing resource
- **THEN** the evaluation rejects the incomplete suite

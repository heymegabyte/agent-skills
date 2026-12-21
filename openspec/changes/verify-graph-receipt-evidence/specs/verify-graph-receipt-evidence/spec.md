## Purpose

Prevent graph telemetry from counting multiple filename aliases of one Codex attempt.

## ADDED Requirements

### Requirement: Canonical attempt names

The Codex reader SHALL require a thirteen-digit millisecond timestamp without leading zeros followed by the producer's unpadded decimal discriminator.

#### Scenario: Equivalent suffixes

- **WHEN** an additional receipt uses a zero-prefixed spelling of an existing suffix with a different trace identifier
- **THEN** direct projection rejects the run and discovery emits none of its counters

#### Scenario: Independent attempts

- **WHEN** distinct attempts in one millisecond include suffix zero
- **THEN** the reader preserves both attempts in timestamp order

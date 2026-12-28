## Purpose

Compare filtered and unfiltered Claude turns under matching conditions using independent sessions and ordered tool evidence.

## ADDED Requirements

### Requirement: Matched Claude turns

The paired evaluation SHALL grade only ordered native observations from independent sessions using the same fixture and model.

#### Scenario: Conflicting stream

- **WHEN** a response precedes its call or a second session appears
- **THEN** reject the evidence without printing the stream

#### Scenario: Replay

- **WHEN** two turns share a session identifier
- **THEN** reject the comparison without disclosing the identifier

#### Scenario: Controlled output

- **WHEN** a filtered response contains multiple artifact references
- **THEN** fail parity without selecting an arbitrary reference

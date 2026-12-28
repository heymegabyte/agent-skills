## Purpose

Ensure planning and review decisions rely on identifiable providers and evidence from the relevant review cycle.

## ADDED Requirements

### Requirement: Validate provider identities before use

The pipeline SHALL reject launchers missing a nonempty whitespace-free name after the approval prefix and reject blank or non-string supplied sessions.

#### Scenario: Incomplete identity

- **WHEN** a provider returns a malformed identity with otherwise usable output
- **THEN** its output cannot support a plan, proposal, assessment or verdict

#### Scenario: Optional session

- **WHEN** topic planning or synthesis omits its session
- **THEN** a valid launcher remains sufficient and any valid supplied session is retained

### Requirement: Bind optional improvement review receipts

The host SHALL validate the identity, digest format and exact evidence set of any supplied improvement review receipt before admitting a wave.

#### Scenario: Host supplies unrelated evidence

- **WHEN** a receipt cites different evidence from the refresh
- **THEN** the pipeline rejects the review before evaluating candidates

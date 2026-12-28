## Purpose

Preserve approved brand and product assets while guiding optional generation through cost limits, authorization and subject review.

## ADDED Requirements

### Requirement: Preserve original assets and identify optional methods

The guides SHALL preserve the thirty choices and align generation with explicit authorization, usage rights and real evidence.

#### Scenario: Prepare a rebuild

- **WHEN** a site already has approved marks, portraits and product captures
- **THEN** the guides preserve their identity and offer optional art only for approved gaps.

### Requirement: Separate requests from authorization

The examples SHALL use model-specific request fields and reject unknown or unbounded costs in offline planning.

#### Scenario: Estimate a batch

- **WHEN** a user receives an estimated request quote without an upper bound
- **THEN** the planning example stops before generation.

#### Scenario: Review a generated candidate

- **WHEN** a candidate meets a numerical score but depicts the wrong subject
- **THEN** the publication check still rejects it and records the unresolved requirement.

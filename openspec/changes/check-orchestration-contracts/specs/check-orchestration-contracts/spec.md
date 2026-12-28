## Purpose

Keep issued architect assignments consistent with stored receipts and the supported authority sources.

## ADDED Requirements

### Requirement: Validate assignment evidence

Assignment creation and validation SHALL require a supported authority source, a nonblank change identity, an explicit recorded instant and the exact receipt fields.

#### Scenario: Unknown authority source

- **WHEN** evidence matches the assignment but its source is absent or unsupported
- **THEN** validation rejects the evidence

#### Scenario: Invalid receipt

- **WHEN** a receipt has a blank change ID, missing or additional fields, an impossible calendar date or a missing time zone
- **THEN** the validator rejects the receipt before use

#### Scenario: Valid assignment

- **WHEN** an eligible architect has a complete assignment and matching evidence from a supported source
- **THEN** the assignment passes runtime validation and the persisted run schema

## Purpose

Keep generated Square clients aligned with the declared API version, required inputs and accurate operation documentation.

## ADDED Requirements

### Requirement: Preserve the declared Square version and inputs

The generated client SHALL send the declared Square date and expose required inputs at compile time.

#### Scenario: Missing invoice location

- **WHEN** a consumer calls ListInvoices without a location
- **THEN** the TypeScript consumer fails to compile

#### Scenario: Reproduction

- **WHEN** a different upstream release is passed to the replay verifier
- **THEN** verification fails before generation

### Requirement: Resolve model documentation

The generator SHALL preserve meaningful references without emitting provider-specific URI schemes.

#### Scenario: Response mislabeled as a request

- **WHEN** a Square response description identifies its matching operation as a request
- **THEN** documentation describes the response and names the actual operation

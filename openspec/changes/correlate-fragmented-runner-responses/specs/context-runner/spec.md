## Purpose

Require fresh, correlated observations from the selected runtime tools before crediting a successful context probe.

## ADDED Requirements

### Requirement: Correlate fragmented response frames

The probe SHALL reject a response that began in its buffer before the corresponding request.

#### Scenario: Buffered prefix

- **WHEN** a server begins the second reply with the first and completes it after the second request
- **THEN** the probe reports degraded statistics without printing server text

#### Scenario: Split notification

- **WHEN** a notification spans the request boundary before the valid reply
- **THEN** the probe processes the correlated reply normally

### Requirement: Complete statistics evidence

The probe SHALL reject contradictory or malformed statistics content.

#### Scenario: Mixed content

- **WHEN** valid statistics are accompanied by an error or a malformed text item
- **THEN** the runner receives a degraded receipt

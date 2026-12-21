## Purpose

Ensure offline telemetry builders preserve missing evidence and avoid publishing private credentials or invented measurements.

## ADDED Requirements

### Requirement: Preserve telemetry evidence boundaries

Public telemetry settings SHALL exclude private credentials and purchase events SHALL use supplied evidence.

#### Scenario: No unique analytics identity

- **WHEN** the client cookie is missing, malformed or ambiguous
- **THEN** extraction returns null and no shared identity is substituted

#### Scenario: Purchase preview

- **WHEN** a caller supplies a valid purchase
- **THEN** the payload excludes synthetic engagement and tag encodings and projects only permitted item fields

#### Scenario: Public settings and deployment claims

- **WHEN** a caller requests client configuration or a security manifest
- **THEN** the builder excludes sensitive settings and distinguishes requested configuration from verified status

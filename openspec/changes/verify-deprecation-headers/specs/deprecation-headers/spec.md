## Purpose

Communicate API retirement timelines with interoperable headers while preserving existing links and older client behavior.

## ADDED Requirements

### Requirement: Lifecycle header interoperability

The helper SHALL emit a structured date for Deprecation and an HTTP date for Sunset, preserve unrelated link values and validate all inputs before the first write.

#### Scenario: Scheduled migration

- **WHEN** a caller announces a dated migration and supplies a documentation target
- **THEN** the UTC epoch seconds round trip and the existing links remain visible

#### Scenario: Invalid migration

- **WHEN** a sunset precedes deprecation or a field is invalid
- **THEN** the response headers remain unchanged and the caller receives an error

#### Scenario: Historic clients

- **WHEN** a client receives an old true value or canonical HTTP date
- **THEN** the reader preserves the old null or dated result

#### Scenario: Packaged helper

- **WHEN** a user installs the npm distribution
- **THEN** the lifecycle utility matches the checked-in source byte for byte

## Purpose

Exercise offline routing against an isolated catalog so inherited settings, skipped tests and corrupt stored vectors cannot hide regressions.

## ADDED Requirements

### Requirement: Reproducible offline router regressions

The suite SHALL test the adjacent router without contacting external providers or writing to inherited state paths, and its wrapper SHALL reject skipped or empty runs.

#### Scenario: Conflicting provider settings

- **WHEN** the host supplies an alternate catalog, telemetry destination, provider and budget
- **THEN** the tests use their own catalog and budget and leave the caller's files alone

#### Scenario: Invalid stored embedding

- **WHEN** a mocked embedding request succeeds and the stored vector is malformed
- **THEN** the test confirms that the request ran, the malformed entry was excluded and a valid control can still rank

## Purpose

Let operators initialize projects from an offline loop package without overwriting existing work or misattributing source revisions.

## ADDED Requirements

### Requirement: Loop sources

The package SHALL include the reviewed loop assets and support initialization from an unpacked tarball.

#### Scenario: Published assets

- **WHEN** an offline packed candidate is unpacked
- **THEN** each manifest inventory file matches the source and initialization tests pass

### Requirement: Verify installation scope

The installer SHALL reject incomplete packages, malformed selectors and linked write targets before modifying any project.

#### Scenario: Invalid selector

- **WHEN** a caller misspells a selector or omits its argument
- **THEN** fail before fleet discovery or writes

#### Scenario: Incomplete or linked destination

- **WHEN** a seed is absent from the distribution or a later shared destination points at project-owned work
- **THEN** stop before changing the first project

#### Scenario: No source checkout

- **WHEN** the package is unpacked outside Git
- **THEN** record a digest of delivered assets without attributing them to a consumer revision

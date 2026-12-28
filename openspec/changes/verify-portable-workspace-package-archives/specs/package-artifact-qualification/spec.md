## Purpose

Confirm that a packaged workspace library resolves its dependencies in a separate consumer installation.

## ADDED Requirements

### Requirement: Verify packed workspace dependency resolution

Package delivery guidance SHALL require a separately installed package
archive and its resolved workspace dependencies when verifying portability.

#### Scenario: A direct JavaScript import succeeds

- **WHEN** a package subpath works from an extracted JavaScript file
- **THEN** the documented gate still verifies the packed manifest and performs a frozen consumer installation

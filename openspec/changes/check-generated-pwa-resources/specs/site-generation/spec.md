## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Validate actual installation resources

The generated-site commands SHALL reject unsupported evidence and inspect referenced resources in the build.

#### Scenario: Malformed data

- **WHEN** the manifest contains null entries or claims missing or incorrect resources
- **THEN** report validation failures without an uncaught exception

#### Scenario: Offline fallback

- **WHEN** the fallback is missing, indexed, empty or depends on an external file
- **THEN** fail the build and identify the reason

#### Scenario: Reference kit

- **WHEN** the published template is populated with a coherent fixture
- **THEN** active reordered head attributes, icons and local screenshot references pass

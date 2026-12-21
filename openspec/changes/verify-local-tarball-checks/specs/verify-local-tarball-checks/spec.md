## Purpose

Identify local archive references in shared package consumers.

## ADDED Requirements

### Requirement: Scoped local archive detection

The advisory SHALL detect local tarball references for either supported shared scope in ordinary dependency maps.

#### Scenario: Local archive

- **WHEN** a package manifest points a shared dependency at a local tgz, tar or tar.gz archive
- **THEN** the rule emits a warning for the dependency

#### Scenario: Unrelated reference

- **WHEN** a registry range, remote archive, directory link or documentation example resembles a local pin
- **THEN** the check emits no warning for that reference

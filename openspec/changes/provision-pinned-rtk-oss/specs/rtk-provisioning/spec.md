## Purpose

Verify the pinned RTK archive and executable before activation, support offline installation and preserve binaries managed by other installers.

## ADDED Requirements

### Requirement: Provision the pinned Apache-only RTK artifact

The bootstrap installer SHALL verify the official platform archive and executable identity before activation.

#### Scenario: Offline archive is cached

- **WHEN** a matching archive is present in the installer cache
- **THEN** installation SHALL verify and use it without network access

#### Scenario: Artifact is corrupt

- **WHEN** an archive digest disagrees with the release pin
- **THEN** installation SHALL fail before changing the active binary

#### Scenario: An active executable is unmanaged

- **WHEN** the destination is already owned by a different installer
- **THEN** installation SHALL preserve it and report the conflict

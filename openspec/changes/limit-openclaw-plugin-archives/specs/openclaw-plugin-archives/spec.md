## Purpose

Prevent local artifacts from entering OpenClaw plugin archives while retaining the declared runtime entry points.

## ADDED Requirements

### Requirement: Ship only the approved runtime files

Both plugins SHALL package the manifest, package metadata and declared runtime files without local state or build caches.

#### Scenario: Local files beside plugin source

- **WHEN** a package directory also contains logs, private settings, bytecode and an unrelated script
- **THEN** the archive contains only the expected package and runtime files

#### Scenario: Extracted plugin

- **WHEN** the declared extension is imported from an extracted archive
- **THEN** runtime identity and package version match the manifest and the fleet backend resolves its packaged CLI

#### Scenario: Optional harness

- **WHEN** the extracted fleet extension receives a valid private graph configuration
- **THEN** the registered harness ID matches the manifest activation list

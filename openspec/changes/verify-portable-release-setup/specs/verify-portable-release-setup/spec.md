## Purpose

Make portable release setup reproducible without granting implicit authority to deploy or restore data.

## ADDED Requirements

### Requirement: Distinguish local presence from authorization

Doctor SHALL report only nonblank token and account presence for Cloudflare and indicate that authentication remains unverified.

#### Scenario: Legacy or blank settings

- **WHEN** a caller supplies only a legacy pair and a blank scoped token
- **THEN** no scoped token is reported and no credential value appears

### Requirement: Reproduce portable planning

The documented bundle SHALL support planning from a clean target without the central registry.

#### Scenario: Resolve a pending site

- **WHEN** the target manifest has pending DNS and no alternate endpoint
- **THEN** the production destination is identifiable and the verification URL remains unset

### Requirement: Include the release bundle in distribution

The npm and JSR publication manifests SHALL include both control-plane guides, the CLI and all eight commands.

#### Scenario: Inspect the portable bundle

- **WHEN** the publication inventory is generated
- **THEN** the documented release files are available without including the desktop sites registry

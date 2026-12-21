## Purpose

Keep names, descriptions, routing fields and references consistent across source skills, generated catalogs and release archives.

## ADDED Requirements

### Requirement: Validate shared fields before release

The validator SHALL reject missing or malformed headers, duplicate keys, mismatched portable names, blank or oversized descriptions, non-text compatibility and non-string metadata entries.

#### Scenario: Linked entry changes name

- **WHEN** a public directory points to a valid skill with a different name
- **THEN** validation reports the alias path and name mismatch

#### Scenario: Archive omits directory symlinks

- **WHEN** a numbered source or generated portable entry has invalid metadata
- **THEN** archive validation fails before release

#### Scenario: Extended metadata

- **WHEN** a valid skill declares routing keys alongside the common fields
- **THEN** validation retains those extensions and checks links

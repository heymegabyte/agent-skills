## Purpose

Keep names, descriptions, routing fields and references consistent across source skills, generated catalogs and release archives.

## ADDED Requirements

### Requirement: Catalog metadata fidelity

Release tools SHALL agree on discovery fields and preserve compatibility text and valid local submodule lists.

#### Scenario: Valid YAML

- **WHEN** comments, quoted filenames and folded scalars occur in a skill header
- **THEN** both mirror layouts carry the decoded text and resolve the declared guides

#### Scenario: Invalid source

- **WHEN** a header has duplicate keys, incorrect types or a mismatched name
- **THEN** both generators fail with the source path before modifying outputs

#### Scenario: Archive validation

- **WHEN** a package is unpacked away from Git
- **THEN** its own validator loads the packaged parser and checks the included entries

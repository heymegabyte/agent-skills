## Purpose

Verify that each essential website document can be recovered from the manifest.

## ADDED Requirements

### Requirement: Reachable recovery documents

The gate SHALL validate visible wiki links against the expected document for each essential and declared pack member.

#### Scenario: Hidden references

- **WHEN** a required link occurs only in frontmatter, comments or fenced examples
- **THEN** CI reports that entry as unrecoverable

#### Scenario: Missing document

- **WHEN** a referenced rule, skill or build submodule is absent
- **THEN** CI fails and the ordinary report identifies the entry

#### Scenario: Invalid pack

- **WHEN** the website pack is malformed or omits its own recovery manifest
- **THEN** the gate exits unsuccessfully without a passing summary

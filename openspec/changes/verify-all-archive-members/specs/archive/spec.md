## Purpose

Verify that the full package inventory survives extraction and installation unchanged before running consumer commands.

## ADDED Requirements

### Requirement: Verify the entire package

The verifier SHALL check every reported path against the source, unpacked and installed
files before executing package commands. The required catalog SHALL remain independently enforced.

#### Scenario: Undeclared extracted file

- **WHEN** extraction contains an unreported regular file
- **THEN** verification fails even when all required paths match

#### Scenario: Optional file differs after installation

- **WHEN** a reported file outside the required list changes after installation
- **THEN** the consumer check rejects it before running the CLI

#### Scenario: A parent is a link

- **WHEN** any reported path passes through a symbolic link beneath the package root
- **THEN** no comparison of the linked content is attempted

#### Scenario: Omitted tracked source

- **WHEN** a tracked regular file matches a configured release pattern and no exclusion
- **THEN** the verifier requires that file even if the pack report and archive both omit it

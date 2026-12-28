## Purpose

Preserve the exact reviewed website guidance across personal clients and detect changes to upstream or staged Markdown before installation.

## ADDED Requirements

### Requirement: Rebuild a reviewed portable skill

The offline command SHALL accept only an explicit approved skill name and its pinned Markdown source. It SHALL publish the reviewed output on standard output only after checking its complete digest.

#### Scenario: Reproduce a website guide
- **WHEN** the operator supplies a pinned public theme.tools guide or one of the two pinned json-render sources
- **THEN** the output matches the registered edition byte for byte
- **AND** the json-render editions retain the typed catalog constraints and omit the external decision model

#### Scenario: Refuse unknown or damaged input
- **WHEN** an operator supplies an unsupported name, a mismatched revision, a truncated file, an empty stream or more than 32 KiB
- **THEN** the process fails without printing any input or producing an installation

### Requirement: Distinguish editions from their sources

The operator SHALL be able to verify the final Markdown independently without installing a skill or contacting a service.

#### Scenario: Verify a stored edition
- **WHEN** a final Markdown file matches the selected output digest
- **THEN** verification reports only the selector, digest and byte length

#### Scenario: Verify an unmodified schema guide
- **WHEN** the upstream json-render core source is passed to the final-file verifier
- **THEN** verification rejects it because it lacks the reviewed changes

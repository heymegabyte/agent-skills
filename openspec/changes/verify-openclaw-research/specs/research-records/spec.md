## Purpose

Reproduce the October research rankings, citations, implementation choices and validation totals from the dated evidence alone.

## ADDED Requirements

### Requirement: Reproducible October report

The offline verifier SHALL compare all ranked decisions, selected implementation details, registered sources and recorded validation totals against the dated evidence.

#### Scenario: Missing citation or implementation

- **WHEN** a selected decision drops a citation or implementation path
- **THEN** verification fails and identifies the decision without printing archive contents

#### Scenario: Historical summary

- **WHEN** the recorded implementation revision or test count conflicts with the snapshot
- **THEN** verification fails without querying a running service

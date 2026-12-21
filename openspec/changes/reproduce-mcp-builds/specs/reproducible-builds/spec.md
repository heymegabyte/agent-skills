## Purpose

Rebuild the server suite from consistent dependency locks and compare isolated build output with tracked JavaScript.

## ADDED Requirements

### Requirement: Build against the locked graph

The build check SHALL stop if a generated package has incompatible dependencies or if the authoritative lockfiles disagree.

#### Scenario: lock drift

- **WHEN** the generated dependency sets or lock records differ
- **THEN** report the incompatible package before installing.

#### Scenario: reproducible build

- **WHEN** all dependency contracts agree
- **THEN** build the 18 servers in isolation and compare the tracked JavaScript output.

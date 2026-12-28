## Purpose

Repair policy drift in authored skills and profiles while preserving generated copies, examples and unrelated checkout content.

## ADDED Requirements

### Requirement: Apply policy within a selected checkout

The enforcer SHALL preserve compact lifecycle references and generated files, reject redirected
write targets and identify drift without writing when requested.

#### Scenario: Root contains mirrors

- **WHEN** a canonical skill and generated copy share a missing directive
- **THEN** only the source is eligible for direct repair

#### Scenario: Unsafe later input

- **WHEN** a candidate file is redirected or malformed
- **THEN** the run fails before writing any planned changes

### Requirement: Respect document structure

The enforcer SHALL repair real policy sections while preserving unrelated text and examples.

#### Scenario: Missing reuse bullet

- **WHEN** a profile shows the reuse marker only inside a fenced example
- **THEN** a real bullet is added to the policy section and a repeat run changes nothing

## Purpose

Give operators separate inspection and installation modes so invalid inputs or destinations cannot leave a partially updated harness.

## ADDED Requirements

### Requirement: Explicit generation modes

The generator SHALL keep imports and inspection read-only, reject unsupported argument combinations and validate its source metadata before writing.

#### Scenario: Mistyped verification flag

- **WHEN** the operator passes an unknown or conflicting flag
- **THEN** generation fails and existing outputs are preserved

#### Scenario: Inconsistent release data

- **WHEN** the policy header, plugin version or skill inventory is invalid
- **THEN** the generator fails without publishing manifests

### Requirement: Validated projection sets

The generator SHALL preflight every output before replacing changed files and SHALL bind policy operations to the selected checkout root and revision.

#### Scenario: A later destination fails validation

- **WHEN** a destination is redirected, invalid or a required target is absent
- **THEN** no earlier file is updated

#### Scenario: Repeated verified installation

- **WHEN** an operator installs the same valid canonical policy twice
- **THEN** the second operation leaves target files untouched and reports no changes

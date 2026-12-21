## Purpose

Show exactly which repositories have valid theme bindings and distinguish local installation from verified external adoption.

## ADDED Requirements

### Requirement: Observed local manifest results

The estate command SHALL count only checked repositories with readable version two bindings and SHALL distinguish manifest installation from live adoption.

#### Scenario: Existing consumer

- **WHEN** a valid version two project with custom fields is present
- **THEN** the file stays byte identical and the receipt reflects its declared packages

#### Scenario: Broken sibling

- **WHEN** a manifest is malformed or belongs to another project
- **THEN** preserve it and report failure while processing other repositories

#### Scenario: Unobserved external state

- **WHEN** no project registration or upstream merge was performed
- **THEN** the run reports zero of each and keeps proposed contributions separate

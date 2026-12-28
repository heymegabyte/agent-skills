## Purpose

Refresh routing fields from complete YAML headers while preserving the last usable catalog if parsing fails.

## ADDED Requirements

### Requirement: Read complete routing headers

The router SHALL keep its local catalog consistent with decoded source metadata.

#### Scenario: Refresh a changed catalog

- **WHEN** the local router reads the current source
- **THEN** Every published trigger, path, dependency and description agrees with YAML parsing. Invalid header reads leave the prior database intact.

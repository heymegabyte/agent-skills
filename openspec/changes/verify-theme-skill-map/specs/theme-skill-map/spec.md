## Purpose

Keep skill and provider guidance aligned with a complete, unambiguous map of shared packages that can be verified from the checkout alone.

## ADDED Requirements

### Requirement: Complete package routing

The checker SHALL validate every canonical, supplemental and provider route against the versioned schema and reject duplicate keys, missing or unknown routes, blank or duplicate entries and malformed package IDs. Every canonical skill and the provider template SHALL reference both routing files in the required contract section.

#### Scenario: Production routing

- **WHEN** every route is valid and contract references are present
- **THEN** the checker succeeds without reading a sibling checkout

#### Scenario: Bad route in a mixed array

- **WHEN** a provider or supplemental package list contains both a valid package and an invalid package
- **THEN** validation fails with the affected path

#### Scenario: Ambiguous routing

- **WHEN** two JSON keys decode to the same member in one object
- **THEN** the checker rejects the document before using its routes

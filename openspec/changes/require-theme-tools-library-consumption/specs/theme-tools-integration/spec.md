## Purpose

Verify shared functionality through the installed library’s public exports and route missing capabilities back to the upstream package.

## ADDED Requirements

### Requirement: Consume the upstream library

Skills SHALL route shared changes to heymegabyte/theme.tools and consume its public package exports.

#### Scenario: The consumer installation lacks an export

- **WHEN** an export works through a developer checkout but fails from the installed library
- **THEN** qualify or fix the upstream package, update the consumer dependency and verify a clean install
- **AND** exclude consumer-built source subsets and silent checkout fallbacks from release evidence

## Purpose

Keep the reusable site build prompt consistent with the installed content pipeline, accessible defaults and the authority granted for each build.

## ADDED Requirements

### Requirement: Safe site prompt

The prompt SHALL separate untrusted data from instructions, preserve readable content and require verified public destinations and authorized release checks.

#### Scenario: Degraded browser or incomplete business data

- **WHEN** fonts or scripts fail or a destination is unverified
- **THEN** content remains readable and unverified actions and locale links stay unavailable

#### Scenario: Blog migration

- **WHEN** the example records pass through the shipped importer and parser
- **THEN** valid typed records round trip without losing data and unsupported block types fail

#### Scenario: Contact submission

- **WHEN** required server verification fails
- **THEN** delivery is blocked and the visitor receives an accessible recovery path

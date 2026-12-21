## Purpose

Identify the source behind an untagged Worker by comparing deployed modules, routes and bindings with an isolated candidate build.

## ADDED Requirements

### Requirement: Verify an untagged serving version

Deployment guidance SHALL verify the active Worker module identities
against the candidate source when exact serving-source provenance is missing.

#### Scenario: Live routes match an isolated build

- **WHEN** an untagged Worker and a candidate build return equivalent public pages
- **THEN** the guide requires independent module, route and binding evidence before source reconciliation

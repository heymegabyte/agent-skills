# Shared library bindings in skills

## Purpose

Keep shared rendering and service code in theme.tools. Let the catalog describe how each local surface consumes those capabilities.

## ADDED Requirements

### Requirement: Trace shared capabilities to the consuming surface

The repository SHALL describe its applicable theme.tools bindings in `theme.tools.json` and provide an executable check of declared routes and component ownership. A passing manifest check alone SHALL NOT be treated as evidence of an operating service or published release.

#### Scenario: Review a declared binding

- **WHEN** a maintainer verifies a consumer mapping
- **THEN** the check identifies the declared surface and its shared package
- **AND** the maintainer records runtime and deployment evidence separately

## Purpose

Keep catalog generator tests reproducible and limit temporary disk use by excluding local dependency installations from fixtures.

## ADDED Requirements

### Requirement: Isolate catalog fixtures from installed dependencies

Recursive skill catalog fixture copies SHALL omit entries named `node_modules` at every depth while retaining other input names.

#### Scenario: A developer has installed dependencies

- **WHEN** a fixture source contains root and nested `node_modules` directories alongside a manifest and `node_modules.md`
- **THEN** the fixture contains the manifest and guide and neither dependency directory
- **AND** the source remains intact

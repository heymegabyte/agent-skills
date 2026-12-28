## Purpose

Prevent invalid fleet selections from triggering side effects in an owner module.

## ADDED Requirements

### Requirement: Installed fleet policy loading

The installed fleet entrypoint SHALL load its bundled policy helpers without executing reconciliation on import or enabling general TypeScript loading.

#### Scenario: Consumer imports the installed fleet entrypoint

- **WHEN** Node imports the module under node_modules without external loaders
- **THEN** the import succeeds silently on stdout and leaves unrelated TypeScript dependencies under native loading rules

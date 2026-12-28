## ADDED Requirements

### Requirement: Workshop backend build

Backend release verification SHALL include the pinned backend and shared TypeScript packages.

#### Scenario: The frontend succeeds but backend diagnostics remain

- **WHEN** the frontend succeeds but backend diagnostics remain
- **THEN** keep the release blocked at the backend stage and retain the diagnostics by package

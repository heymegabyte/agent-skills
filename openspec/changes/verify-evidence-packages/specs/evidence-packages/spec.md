## ADDED Requirements

### Requirement: Store private evidence packages

The guide SHALL finalize recordings before upload, reserve private object keys per run and expose only committed manifests.

#### Scenario: A video upload fails

- **WHEN** the object write fails
- **THEN** no complete manifest is published

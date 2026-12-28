## Purpose

Verify OAuth sign-in against the selected provider while keeping sensitive redirect parameters private and reporting incomplete provisioning.

## ADDED Requirements

### Requirement: Preserve the deployment scope of OAuth declarations

An inventory SHALL distinguish top-level declarations from each named environment and keep variable names separate from secret requirements. Unreadable or ambiguous input SHALL produce a failure with no partial inventory or reflected values.

#### Scenario: A pair is split across scopes
- **WHEN** a Google client ID appears at the top level and a Google secret is required only in a named environment
- **THEN** neither result contains the combined pair

#### Scenario: One scope cannot be read
- **WHEN** an environment repeats a field or carries malformed requirements
- **THEN** no records are returned for that file

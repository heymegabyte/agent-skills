## Purpose

Bind analytics provisioning to the intended project and publish local identifiers only after every configured provider confirms the selection.

## ADDED Requirements

### Requirement: Bind analytics to the selected project

Provisioning SHALL use an unambiguous account and project and SHALL withhold output if any configured provider fails.

#### Scenario: Lookup or creation fails

- **WHEN** a lookup fails or a new PostHog project cannot be created
- **THEN** stop without publishing another project's identifiers

#### Scenario: Existing resources appear on later pages

- **WHEN** paginated results include the requested destination
- **THEN** reuse the exact match without creating a duplicate or forwarding credentials to another origin

#### Scenario: Local output

- **WHEN** local configuration is requested
- **THEN** update only validated assignments and preserve unrelated content without following a destination symlink

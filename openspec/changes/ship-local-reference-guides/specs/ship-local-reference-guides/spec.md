## Purpose

Keep the on-demand local reference set available to installed catalog consumers.

## ADDED Requirements

### Requirement: Local guides in distributions

Both release inventories SHALL include every local Markdown reference reached by a catalog rule or skill.

#### Scenario: Reference missing from one distribution

- **WHEN** an existing source guide is omitted from the npm archive or JSR selection
- **THEN** the release check fails and names the missing document

#### Scenario: Explicit external link

- **WHEN** a rule links to historical documentation through a repository URL
- **THEN** the source check verifies the repository path without requiring that external example in the distribution

#### Scenario: Installed consumer

- **WHEN** the package is installed offline
- **THEN** the local reference audit succeeds without consulting a source checkout

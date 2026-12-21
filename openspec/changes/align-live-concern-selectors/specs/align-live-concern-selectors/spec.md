## Purpose

Use live fingerprint selectors for frontend and service integration guidance.

## ADDED Requirements

### Requirement: Project signals match relevant selectors

The catalog SHALL use exact fingerprint values for UI and integration guidance.

#### Scenario: Recognized projects

- **WHEN** a project declares a supported frontend stack, shared platform or integration dependency
- **THEN** the corresponding guidance passes the offline router's path check

#### Scenario: Unmarked directory

- **WHEN** the router inspects an empty unrelated directory
- **THEN** none of these path selectors match and the component rule retains its mandatory priority

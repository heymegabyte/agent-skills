## ADDED Requirements

### Requirement: Consistent Emdash frontend routing

Frontend stack selection SHALL use React, Vite, and ui.theme.tools for Emdash sites and applications regardless of product size.

#### Scenario: Select the stack for a dashboard

- **WHEN** an agent plans a new Emdash dashboard or portal
- **THEN** it selects the same frontend stack as a marketing site and scales architecture within that stack

#### Scenario: Maintain an existing Angular application

- **WHEN** the user explicitly authorizes maintenance in an existing Angular codebase
- **THEN** the agent can consult the Angular maintenance reference for that codebase

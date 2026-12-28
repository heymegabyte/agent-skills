## Purpose

Keep routing proportional when a request mixes application ownership, shared design work, credential handling or catalog research.

## ADDED Requirements

### Requirement: Preserve independent ownership decisions

Hydration SHALL keep explicit reuse candidates in mixed requests while retaining local composition responsibilities.

#### Scenario: Mixed product change

- **WHEN** a request contains local editorial work and a reusable hook
- **THEN** hydration records the shared hook route and preserves consumer ownership of product details

#### Scenario: Access credentials

- **WHEN** a request only rotates an access token
- **THEN** hydration adds no shared design-token route

### Requirement: Match the requested catalog

Hydration SHALL expand an MCP catalog only when the request connects MCP to the catalog subject.

#### Scenario: Unrelated domains

- **WHEN** a user asks for a product catalog and an independent MCP check
- **THEN** no MCP catalog requirements or selection records are generated

#### Scenario: Account scope

- **WHEN** a catalog explicitly excludes accounts
- **THEN** the proposals omit the conditional account capability and retain specific checks for every remaining capability

#### Scenario: Incomplete installed ownership map

- **WHEN** a required shared route is missing or a package uses the wrong scope
- **THEN** hydration rejects the map before emitting an ownership recommendation

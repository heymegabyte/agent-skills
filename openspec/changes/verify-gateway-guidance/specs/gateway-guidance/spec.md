## Purpose

Keep gateway advice consistent with the authorized client route.

## ADDED Requirements

### Requirement: Distinguish route selection from authorization

The guide SHALL identify the policy and launcher, distinguish internal and product routes and preserve the credential requirement.

#### Scenario: A caller selects a gateway model

- **WHEN** a caller follows a documented model example
- **THEN** the route matches provider policy and requires a scoped gateway credential

#### Scenario: Discovery succeeds

- **WHEN** a client can list models
- **THEN** the guide requires independent inference evidence before reporting the model usable

## Purpose

Honor the order of named skills within budget and retain local ranking when authenticated embedding requests cannot succeed.

## ADDED Requirements

### Requirement: Explicit request order

The router SHALL prioritize skills named in the prompt over generic phrase matches while respecting mandatory and reserved groups, dependencies and the configured capacity.

#### Scenario: Competing triggers

- **WHEN** only one directly requested skill fits after reservations
- **THEN** the first named group that fits is selected before incidental phrase matches

### Requirement: Scoped optional embedding requests

The embedding client SHALL require both an account and an API token and reject unsuccessful provider responses.

#### Scenario: Unavailable credentials

- **WHEN** credentials are incomplete or the local helper fails
- **THEN** the client makes no network request and ordinary routing can use local ranking

#### Scenario: Failed response

- **WHEN** a failed provider envelope includes apparent vector data
- **THEN** the router discards that response and cannot publish it as a successful rebuild

#### Scenario: Command options are invalid

- **WHEN** a caller passes an unsupported option such as --offline to rebuild-index or a malformed tracking destination
- **THEN** dispatch rejects the command before provider access or a state write
